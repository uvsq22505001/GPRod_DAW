import {mkdirSync, readFileSync, renameSync, writeFileSync} from "fs"
import {resolve} from "path"
import type {IncomingMessage, ServerResponse} from "http"
import {defineConfig} from "vite"
import tailwindcss from "@tailwindcss/vite"
import crossOriginIsolation from "vite-plugin-cross-origin-isolation"
import viteCompression from "vite-plugin-compression"
import {BuildInfo} from "./src/BuildInfo"
import {existsSync} from "node:fs"

export default defineConfig(({command}) => {
    const uuid = generateUUID()
    console.debug(uuid)

    const env = process.env.NODE_ENV as BuildInfo["env"]
    const date = Date.now()
    const certsExist = existsSync(resolve(__dirname, "../../../certs/localhost-key.pem"))

    // Determine base path for production CI builds
    const isCI = process.env.CI === "true"
    const branchName = process.env.BRANCH_NAME || "main"
    const isMainBranch = branchName === "main"
    const envFolder = isMainBranch ? "main" : "dev"
    const base = (command === "build" && isCI) ? `/${envFolder}/releases/${uuid}/` : "/"

    // AI bridge: the browser can't write to disk, so these endpoints relay the
    // export JSON to the ACE watcher folder (workspace/orkspace) and read results back.
    const aiRoot = resolve(__dirname, "../../../workspace/orkspace")
    const handleAi = (req: IncomingMessage, res: ServerResponse, next: () => void): void => {
        const url = req.url
        if (url === undefined || !url.startsWith("/api/ai/")) {return next()}
        const parsed = new URL(url, "http://localhost")
        const id = (parsed.searchParams.get("id") ?? "").replace(/[^a-zA-Z0-9._-]/g, "_")
        const requestsDir = resolve(aiRoot, "requests")
        const responsesDir = resolve(aiRoot, "responses")
        res.setHeader("Content-Type", "application/json")
        if (parsed.pathname === "/api/ai/request" && req.method === "POST") {
            if (id === "") {res.statusCode = 400; res.end(JSON.stringify({error: "missing id"})); return}
            const chunks: Array<Buffer> = []
            req.on("data", chunk => chunks.push(chunk as Buffer))
            req.on("end", () => {
                mkdirSync(requestsDir, {recursive: true})
                const tmp = resolve(requestsDir, `.${id}.json.tmp`)
                const final = resolve(requestsDir, `${id}.json`)
                writeFileSync(tmp, Buffer.concat(chunks))
                renameSync(tmp, final) // atomic: the watcher never sees a partial file
                res.end(JSON.stringify({id}))
            })
            req.on("error", () => {res.statusCode = 500; res.end(JSON.stringify({error: "stream error"}))})
            return
        }
        if (parsed.pathname === "/api/ai/response" && (req.method === "GET" || req.method === undefined)) {
            const responsePath = resolve(responsesDir, `${id}.response.json`)
            const errorPath = resolve(responsesDir, `${id}.error.json`)
            if (existsSync(responsePath)) {
                res.end(JSON.stringify({status: "done", response: JSON.parse(readFileSync(responsePath, "utf8"))}))
            } else if (existsSync(errorPath)) {
                const data = JSON.parse(readFileSync(errorPath, "utf8"))
                res.end(JSON.stringify({status: "error", error: data?.error ?? "AI processing failed"}))
            } else {
                res.end(JSON.stringify({status: "processing"}))
            }
            return
        }
        next()
    }

    return {
        base,
        define: {
            "import.meta.env.BUILD_UUID": JSON.stringify(uuid)
        },
        resolve: {
            alias: {
                "@": resolve(__dirname, "./src")
            }
        },
        optimizeDeps: {
            exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util", "monaco-editor", "onnxruntime-web"]
        },
        build: {
            target: "esnext",
            minify: true,
            sourcemap: true,
            modulePreload: false, // Disable modulepreload polyfill injection
            rollupOptions: {
                input: {
                    main: resolve(__dirname, "index.html"),
                    studio: resolve(__dirname, "studio.html"),
                    "overlay-preview": resolve(__dirname, "overlay-preview.html")
                },
                output: {
                    format: "es",
                    entryFileNames: `[name].${uuid}.js`,
                    chunkFileNames: `[name].${uuid}.js`,
                    assetFileNames: `[name].${uuid}.[ext]`
                }
            }
        },
        esbuild: {
            target: "esnext"
        },
        clearScreen: false,
        server: {
            port: 8080,
            host: "localhost",
            https: command === "serve" ? {
                key: readFileSync(resolve(__dirname, "../../../certs/localhost-key.pem")),
                cert: readFileSync(resolve(__dirname, "../../../certs/localhost.pem"))
            } : undefined,
            headers: {
                "Cross-Origin-Opener-Policy": "same-origin",
                "Cross-Origin-Embedder-Policy": "require-corp",
                "Cross-Origin-Resource-Policy": "cross-origin"
            },
            fs: {
                // Allow serving files from the entire workspace
                allow: [resolve(__dirname, "../../../")]
            },
            hmr: {
                overlay: false
            }
        },
        preview: {
            port: 8080,
            host: "localhost",
            https: certsExist ? {
                key: readFileSync(resolve(__dirname, "../../../certs/localhost-key.pem")),
                cert: readFileSync(resolve(__dirname, "../../../certs/localhost.pem"))
            } : undefined,
            headers: {
                "Cross-Origin-Opener-Policy": "same-origin",
                "Cross-Origin-Embedder-Policy": "require-corp",
                "Cross-Origin-Resource-Policy": "cross-origin"
            }
        },
        plugins: [
            tailwindcss(),
            {
                name: "ai-bridge",
                configureServer(server) {server.middlewares.use(handleAi)},
                configurePreviewServer(server) {server.middlewares.use(handleAi)}
            },
            crossOriginIsolation(),
            viteCompression({
                algorithm: "brotliCompress"
            }),
            {
                name: "generate-date-json",
                buildStart() {
                    const outputPath = resolve(__dirname, "public", "build-info.json")
                    writeFileSync(outputPath, JSON.stringify({date, uuid, env} satisfies BuildInfo, null, 2))
                    console.debug(`Build info written to: ${outputPath}`)
                }
            },
            {
                // Routes extensionless requests to the right HTML entry:
                //   /                -> index.html       (WIN landing page)
                //   /overlay-preview -> overlay-preview.html
                //   everything else  -> studio.html      (the DAW SPA)
                name: "spa",
                configureServer(server) {
                    const landing = resolve(__dirname, "index.html")
                    const studio = resolve(__dirname, "studio.html")
                    const overlay = resolve(__dirname, "overlay-preview.html")
                    server.middlewares.use((req, res, next) => {
                        const url: string | undefined = req.url
                        if (url === undefined || url.startsWith("/@vite/")) {return next()}
                        const pathname = url.split("?")[0]
                        if (pathname.includes(".") || pathname.startsWith("/api/")) {return next()}
                        if (pathname === "/" || pathname === "") {
                            res.end(readFileSync(landing))
                        } else if (pathname === "/overlay-preview") {
                            res.end(readFileSync(overlay))
                        } else {
                            res.end(readFileSync(studio))
                        }
                    })
                },
                configurePreviewServer(server) {
                    const dist = resolve(__dirname, "dist")
                    server.middlewares.use((req, res, next) => {
                        const url: string | undefined = req.url
                        if (url === undefined) {return next()}
                        const pathname = url.split("?")[0]
                        if (pathname.includes(".") || pathname.startsWith("/api/")) {return next()}
                        if (pathname === "/" || pathname === "") {
                            res.setHeader("Content-Type", "text/html")
                            res.end(readFileSync(resolve(dist, "index.html")))
                        } else if (pathname === "/overlay-preview") {
                            res.setHeader("Content-Type", "text/html")
                            res.end(readFileSync(resolve(dist, "overlay-preview.html")))
                        } else {
                            res.setHeader("Content-Type", "text/html")
                            res.end(readFileSync(resolve(dist, "studio.html")))
                        }
                    })
                }
            }
        ]
    }
})

const generateUUID = () => {
    const format = crypto.getRandomValues(new Uint8Array(16))
    format[6] = (format[6] & 0x0f) | 0x40 // Version 4 (random)
    format[8] = (format[8] & 0x3f) | 0x80 // Variant 10xx for UUID
    const hex: string[] = []
    for (let i = 0; i < 256; i++) {hex[i] = (i + 0x100).toString(16).substring(1)}
    return hex[format[0]] + hex[format[1]] +
        hex[format[2]] + hex[format[3]] + "-" +
        hex[format[4]] + hex[format[5]] + "-" +
        hex[format[6]] + hex[format[7]] + "-" +
        hex[format[8]] + hex[format[9]] + "-" +
        hex[format[10]] + hex[format[11]] +
        hex[format[12]] + hex[format[13]] +
        hex[format[14]] + hex[format[15]]
}