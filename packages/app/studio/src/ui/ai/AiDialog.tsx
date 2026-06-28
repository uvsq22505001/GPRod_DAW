import {createElement} from "@opendaw/lib-jsx"
import {isDefined, Nullable} from "@opendaw/lib-std"
import {Promises} from "@opendaw/lib-runtime"
import {Colors, IconSymbol} from "@opendaw/studio-enums"
import {StudioService} from "@/service/StudioService"
import {Dialog} from "@/ui/components/Dialog"
import {Surface} from "@/ui/surface/Surface"
import {collectAiExport} from "@/service/ai/AiExport"
import {runAiRequest} from "@/service/ai/AiBridge"
import {
    AiVariations,
    applyAudioVariation,
    applyMidiVariation,
    base64ToArrayBuffer,
    extractVariations,
    findRegionContext,
    PendingApply
} from "@/service/ai/AiApply"

const button = (label: string, onClick: () => void, primary = false): HTMLButtonElement => {
    const element: HTMLButtonElement = <button>{label}</button>
    element.onclick = onClick
    element.style.cssText = "padding:0.35em 0.85em;border-radius:0.4em;border:none;cursor:pointer;font:inherit;font-size:0.75rem;"
        + (primary
            ? "color:#14121f;background:var(--color-brand);"
            : "color:var(--color-bright);background:rgba(255,255,255,0.08);")
    return element
}

export const showAiDialog = (service: StudioService): void => {
    let pending: Nullable<PendingApply> = null
    const status: HTMLElement = <div style={{fontSize: "0.75rem", minHeight: "1.25em", color: Colors.shadow.toString()}}/>
    const results: HTMLElement = <div style={{display: "flex", flexDirection: "column", gap: "0.5em"}}/>
    const setStatus = (message: string, color = Colors.shadow): void => {
        status.textContent = message
        status.style.color = color.toString()
    }
    const clear = (element: HTMLElement): void => {while (element.firstChild !== null) {element.firstChild.remove()}}

    const cardStyle = {
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5em",
        padding: "0.6em 0.75em", borderRadius: "0.6em",
        border: "1px solid rgba(255,255,255,0.08)",
        background: "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01))"
    }

    const renderPending = (version: number, redraw: () => void): void => {
        clear(results)
        const card: HTMLElement = <div style={{...cardStyle, flexDirection: "column", alignItems: "stretch", gap: "0.6em"}}/>
        const note: HTMLElement = <div style={{fontSize: "0.75rem", color: Colors.cream.toString()}}>{`Applied v${version} to a new "AI" track — keep it?`}</div>
        const row: HTMLElement = <div style={{display: "flex", gap: "0.5em", justifyContent: "end"}}/>
        row.append(
            button("Accept", () => {
                pending?.approve()
                pending = null
                setStatus("Accepted — kept on the new AI track.", Colors.green)
                dialog.close()
            }, true),
            button("Reject", () => {
                pending?.revert()
                pending = null
                setStatus("Reverted.", Colors.shadow)
                redraw()
            })
        )
        card.append(note, row)
        results.append(card)
    }

    const renderVariations = (variations: AiVariations): void => {
        clear(results)
        const header: HTMLElement = <div style={{fontSize: "0.75rem", color: Colors.gray.toString()}}>
            {`AI returned ${variations.items.length} ${variations.kind} variation(s). Apply one to a new track:`}
        </div>
        results.append(header)
        variations.items.forEach(item => {
            const row: HTMLElement = <div style={cardStyle}/>
            row.append(<span style={{fontSize: "0.75rem", color: Colors.bright.toString()}}>{`Variation v${item.version} · ${item.label}`}</span>)
            const applyButton = button("Apply", () => {
                if (isDefined(pending)) {return}
                const context = findRegionContext(service, item.id)
                if (!isDefined(context)) {setStatus("Could not find the original clip for this variation.", Colors.red); return}
                const label = `AI v${item.version} · ${context.label}`
                const buffer = base64ToArrayBuffer(item.data)
                if (variations.kind === "midi") {
                    pending = applyMidiVariation(service, context, buffer, label)
                    setStatus("Applied — review on the timeline, then Accept or Reject.", Colors.brand)
                    renderPending(item.version, () => renderVariations(variations))
                } else {
                    applyButton.disabled = true
                    setStatus("Importing AI audio…", Colors.brand)
                    void applyAudioVariation(service, context, buffer, item.mime, label).then(result => {
                        pending = result
                        setStatus("Applied — review on the timeline, then Accept or Reject.", Colors.brand)
                        renderPending(item.version, () => renderVariations(variations))
                    }, error => {
                        applyButton.disabled = false
                        setStatus(`Could not import audio: ${String(error)}`, Colors.red)
                    })
                }
            }, true)
            row.append(applyButton)
            results.append(row)
        })
    }

    const promptInput: HTMLTextAreaElement = (
        <textarea className="default" rows={4}
                  style={{width: "100%", resize: "vertical", fontFamily: "inherit"}}
                  placeholder="Describe the change, e.g. “make the drop more energetic and add a vocal chop”"/>
    )
    const platformSelect: HTMLSelectElement = (
        <select className="default" style={{width: "100%"}}>
            <option value="">No platform (just edit)</option>
            <option value="spotify">Optimize for Spotify</option>
            <option value="tiktok">Optimize for TikTok</option>
        </select>
    )
    let busy = false
    const send = async (): Promise<void> => {
        if (busy || isDefined(pending)) {return}
        if (!service.hasProfile) {setStatus("Open or create a project first.", Colors.red); return}
        const text = promptInput.value.trim()
        if (text.length === 0) {setStatus("Enter a prompt describing the change.", Colors.red); return}
        clear(results)
        busy = true
        setStatus("Exporting project (MIDI + audio)…", Colors.brand)
        const updateFor = platformSelect.value === "" ? undefined : platformSelect.value
        const exported = await Promises.tryCatch(collectAiExport(service, {text, updateFor}))
        if (exported.status === "rejected") {setStatus(`Export failed: ${String(exported.error)}`, Colors.red); busy = false; return}
        const json = exported.value
        setStatus(`Sending ${json.music.midi.length} MIDI + ${json.music.wav.length} audio piece(s)…`, Colors.brand)
        const run = await Promises.tryCatch(runAiRequest(json, message => setStatus(message, Colors.brand)))
        busy = false
        if (run.status === "rejected") {setStatus(`Bridge error: ${String(run.error)}`, Colors.red); return}
        const result = run.value
        if (result.status === "error") {setStatus(`AI error: ${result.error}`, Colors.red); return}
        if (result.status !== "done") {setStatus("Still processing — check back shortly.", Colors.brand); return}
        const variations = extractVariations(result.response)
        if (!isDefined(variations)) {setStatus("Done — no applicable variations returned (state updated).", Colors.green); return}
        setStatus("Done — choose a variation to apply.", Colors.green)
        renderVariations(variations)
    }
    const dialog = (
        <Dialog headline="AI Copilot" icon={IconSymbol.OpenDAW}
                onCancel={() => {if (isDefined(pending)) {pending.revert(); pending = null}}}
                buttons={[
                    {text: "Send to AI", primary: true, onClick: () => {void send()}},
                    {text: "Close", onClick: handler => handler.close()}
                ]}>
            <div style={{display: "flex", flexDirection: "column", gap: "0.75em", width: "32em", maxWidth: "80vw", padding: "0.5em 0"}}>
                <div style={{display: "flex", flexDirection: "column", gap: "0.25em"}}>
                    <label style={{fontSize: "0.75rem", color: Colors.gray.toString()}}>What should the AI change?</label>
                    {promptInput}
                </div>
                <div style={{display: "flex", flexDirection: "column", gap: "0.25em"}}>
                    <label style={{fontSize: "0.75rem", color: Colors.gray.toString()}}>Virality target</label>
                    {platformSelect}
                </div>
                {status}
                {results}
            </div>
        </Dialog>
    )
    Surface.get().flyout.appendChild(dialog)
    dialog.showModal()
}
