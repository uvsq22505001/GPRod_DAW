import {createElement} from "@opendaw/lib-jsx"

const STUDIO_URL = "/studio"

type FeatureProps = { icon: () => SVGSVGElement, title: string, body: string }
const Feature = ({icon, title, body}: FeatureProps) => (
    <div className="win-card win-reveal rounded-2xl p-6 flex flex-col gap-4">
        <div className="size-11 rounded-xl flex items-center justify-center bg-brand/15 text-brand-bright">
            {icon()}
        </div>
        <h3 className="text-lg text-bright">{title}</h3>
        <p className="text-sm leading-relaxed text-shadow">{body}</p>
    </div>
)

type StepProps = { n: string, title: string, body: string }
const Step = ({n, title, body}: StepProps) => (
    <div className="win-reveal flex flex-col gap-3">
        <div className="flex items-center gap-3">
            <span className="size-9 rounded-full grid place-items-center text-sm bg-brand/15 text-brand-bright border border-brand/30">{n}</span>
            <h3 className="text-base text-bright">{title}</h3>
        </div>
        <p className="text-sm leading-relaxed text-shadow pl-12">{body}</p>
    </div>
)

type StatProps = { value: string, label: string }
const Stat = ({value, label}: StatProps) => (
    <div className="flex flex-col items-center gap-1">
        <span className="text-4xl md:text-5xl win-text-gradient">{value}</span>
        <span className="text-xs uppercase tracking-widest text-shadow">{label}</span>
    </div>
)

type TierProps = {
    name: string, price: string, cadence: string, blurb: string,
    features: ReadonlyArray<string>, cta: string, href: string, popular?: boolean
}
const Tier = ({name, price, cadence, blurb, features, cta, href, popular}: TierProps) => (
    <div className={`win-reveal relative rounded-3xl p-7 flex flex-col gap-6 ${popular ? "win-pop" : "win-card"}`}>
        {popular ? <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[0.7rem] uppercase tracking-widest px-3 py-1 rounded-full win-cta">Most popular</span> : <span/>}
        <div className="flex flex-col gap-2">
            <span className="text-sm uppercase tracking-widest text-brand-bright">{name}</span>
            <div className="flex items-end gap-1">
                <span className="text-4xl text-bright">{price}</span>
                <span className="text-sm text-shadow mb-1">{cadence}</span>
            </div>
            <p className="text-sm text-shadow">{blurb}</p>
        </div>
        <div className="h-px bg-white/10"/>
        <ul className="flex flex-col gap-3 flex-1">
            {features.map(text => (
                <li className="flex items-start gap-2.5 text-sm text-gray">
                    <svg className="size-4 mt-0.5 shrink-0 text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                    <span>{text}</span>
                </li>
            ))}
        </ul>
        <a href={href} className={`text-center rounded-xl py-3 text-sm font-medium ${popular ? "win-cta" : "win-ghost text-bright"}`}>{cta}</a>
    </div>
)

const iconSpark = (): SVGSVGElement => (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>
        <path d="M12 8.5 13.4 12 12 15.5 10.6 12Z"/>
    </svg>
)
const iconWand = (): SVGSVGElement => (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="m3 21 12-12"/><path d="m15 9 3-3"/><path d="M18 3v3M21 6h-3M6 6V3M4.5 4.5 6 6"/>
    </svg>
)
const iconLayers = (): SVGSVGElement => (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>
    </svg>
)
const iconSliders = (): SVGSVGElement => (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 21V14M5 10V3M12 21V12M12 8V3M19 21V16M19 12V3"/>
        <path d="M2 14h6M9 8h6M16 16h6"/>
    </svg>
)

const NavLink = ({href, label}: { href: string, label: string }) => (
    <a href={href} className="text-sm text-gray hover:text-bright transition-colors">{label}</a>
)

const HeroMock = () => (
    <div className="win-float win-card rounded-2xl p-4 w-full max-w-xl shadow-2xl">
        <div className="flex items-center gap-2 pb-3 border-b border-white/5">
            <span className="size-3 rounded-full bg-red/70"/>
            <span className="size-3 rounded-full bg-orange/70"/>
            <span className="size-3 rounded-full bg-green/70"/>
            <span className="ml-2 text-xs text-shadow">G-Production Studio</span>
            <span className="ml-auto text-[0.7rem] px-2 py-0.5 rounded-md bg-brand/15 text-brand-bright">⌘ Copilot</span>
        </div>
        <div className="flex items-center gap-2 my-3 rounded-lg bg-black/30 px-3 py-2">
            <svg className="size-4 text-brand-bright" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="M12 8.5 13.4 12 12 15.5 10.6 12Z"/></svg>
            <span className="text-xs text-gray">"make the drop more energetic and add a vocal chop"</span>
            <span className="ml-auto text-[0.65rem] text-shadow">↵</span>
        </div>
        <div className="flex flex-col gap-2">
            {[
                {label: "Drums", w: "w-[85%]", c: "bg-brand/60"},
                {label: "Bass", w: "w-[60%]", c: "bg-blue/50"},
                {label: "Synth", w: "w-[72%]", c: "bg-green/45"},
                {label: "Vocal", w: "w-[45%]", c: "bg-orange/50"}
            ].map(row => (
                <div className="flex items-center gap-2">
                    <span className="text-[0.65rem] text-shadow w-10 shrink-0">{row.label}</span>
                    <div className="flex-1 h-6 rounded-md bg-white/5 overflow-hidden">
                        <div className={`h-full ${row.w} ${row.c} rounded-md`}/>
                    </div>
                </div>
            ))}
        </div>
        <div className="flex items-end gap-1 h-10 mt-4 win-eq">
            {["0s", "0.15s", "0.3s", "0.45s", "0.6s", "0.2s", "0.4s", "0.1s", "0.5s", "0.25s", "0.35s", "0.05s"].map(delay => (
                <span style={{height: "100%", animationDelay: delay}}/>
            ))}
        </div>
    </div>
)

export const Landing = () => (
    <div className="relative overflow-x-clip">
        <div className="win-glow" style={{top: "-180px", left: "50%", width: "680px", height: "680px", transform: "translateX(-50%)"}}/>
        <div className="absolute inset-0 win-grid h-[820px] pointer-events-none"/>

        {/* NAV */}
        <header className="sticky top-0 z-50 backdrop-blur-md bg-background/70 border-b border-white/5">
            <nav className="mx-auto max-w-6xl px-6 h-16 flex items-center gap-8">
                <a href="/" className="flex items-center"><img src="/g-production.png" alt="G-Production" className="h-16 w-auto"/></a>
                <div className="hidden md:flex items-center gap-7 ml-2">
                    <NavLink href="#features" label="Features"/>
                    <NavLink href="#how" label="How it works"/>
                    <NavLink href="#pricing" label="Pricing"/>
                </div>
                <div className="ml-auto flex items-center gap-3">
                    <a href={STUDIO_URL} className="hidden sm:block text-sm text-gray hover:text-bright transition-colors">Sign in</a>
                    <a href={STUDIO_URL} className="win-cta rounded-xl px-4 py-2 text-sm font-medium">Launch Studio</a>
                </div>
            </nav>
        </header>

        {/* HERO */}
        <section className="relative mx-auto max-w-6xl px-6 pt-20 pb-16 md:pt-28 flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-xs text-brand-bright win-reveal">
                <span className="size-1.5 rounded-full bg-brand-bright"/> AI Music Copilot for labels &amp; producers
            </span>
            <h1 className="win-reveal mt-7 text-4xl md:text-6xl leading-[1.05] max-w-3xl">
                Create, edit, and scale music <span className="win-text-gradient">at the speed of thought</span>
            </h1>
            <p className="win-reveal mt-6 max-w-xl text-base md:text-lg text-gray leading-relaxed">
                G-Production automates the tedious parts of production — generation, cleanup, stems, exports — so your team ships more music, faster, without ever giving up creative control.
            </p>
            <div className="win-reveal mt-9 flex flex-wrap items-center justify-center gap-4">
                <a href={STUDIO_URL} className="win-cta rounded-xl px-7 py-3.5 text-sm font-medium">Get started free</a>
                <a href="#pricing" className="win-ghost rounded-xl px-7 py-3.5 text-sm font-medium text-bright">See pricing</a>
            </div>
            <p className="win-reveal mt-4 text-xs text-shadow">No credit card · Full creative control · Cancel anytime</p>
            <div className="win-reveal mt-14 w-full flex justify-center">
                <HeroMock/>
            </div>
        </section>

        {/* SOCIAL PROOF */}
        <section className="mx-auto max-w-6xl px-6 py-10">
            <p className="text-center text-xs uppercase tracking-widest text-shadow">Trusted by forward-thinking labels &amp; studios</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-12 gap-y-4 opacity-50 text-bright">
                {["NORTHWAVE", "Sable Records", "LUMEN", "Tapehouse", "ØNYX", "Polaris"].map(name => (
                    <span className="text-lg tracking-tight">{name}</span>
                ))}
            </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-20">
            <div className="max-w-2xl win-reveal">
                <span className="text-sm uppercase tracking-widest text-brand-bright">Capabilities</span>
                <h2 className="mt-3 text-3xl md:text-4xl">Your whole production pipeline, automated</h2>
                <p className="mt-4 text-gray leading-relaxed">From the first idea to a release-ready master — G-Production's copilot works alongside you at every stage.</p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <Feature icon={iconSpark} title="AI generation" body="Generate stems, melodies, chord progressions, and full arrangements from a single prompt or reference track."/>
                <Feature icon={iconWand} title="Smart editing" body="Clean noise, retime, pitch-correct, and remix in one click. The copilot suggests edits — you approve them."/>
                <Feature icon={iconLayers} title="Scale production" body="Batch-process entire catalogs: master, tag, and export hundreds of tracks while you focus on the music."/>
                <Feature icon={iconSliders} title="Creative control" body="Every AI action is editable and reversible. G-Production proposes, you decide. Nothing ships without your sign-off."/>
            </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how" className="mx-auto max-w-6xl px-6 py-20">
            <div className="text-center max-w-2xl mx-auto win-reveal">
                <span className="text-sm uppercase tracking-widest text-brand-bright">Workflow</span>
                <h2 className="mt-3 text-3xl md:text-4xl">From prompt to master in three steps</h2>
            </div>
            <div className="mt-14 grid gap-10 md:grid-cols-3">
                <Step n="1" title="Prompt or import" body="Describe the sound you want, hum a melody, or drop in a reference. G-Production understands your intent."/>
                <Step n="2" title="Generate &amp; arrange" body="The copilot produces stems and arrangements in seconds — laid out on a real timeline you can edit."/>
                <Step n="3" title="Refine &amp; release" body="Tweak anything by hand, master with one click, and export release-ready files for every platform."/>
            </div>
        </section>

        {/* STATS */}
        <section className="mx-auto max-w-6xl px-6 py-16">
            <div className="win-card rounded-3xl py-12 px-6 grid grid-cols-2 md:grid-cols-4 gap-10">
                <Stat value="10×" label="Faster delivery"/>
                <Stat value="1M+" label="Stems generated"/>
                <Stat value="100%" label="Creative control"/>
                <Stat value="40+" label="Export targets"/>
            </div>
        </section>

        {/* PRICING */}
       <section id="pricing" className="relative mx-auto max-w-6xl px-6 py-20">
  <div
    className="win-glow"
    style={{
      bottom: "-120px",
      left: "50%",
      width: "560px",
      height: "420px",
      transform: "translateX(-50%)",
      opacity: "0.35",
    }}
  />

  <div className="text-center max-w-2xl mx-auto win-reveal">
    <span className="text-sm uppercase tracking-widest text-brand-bright">
      Pricing
    </span>
    <h2 className="mt-3 text-3xl md:text-4xl">
      Plans built for every scale
    </h2>
    <p className="mt-4 text-gray">
      Start as a creator. Scale to studio-grade infrastructure when your usage grows.
    </p>
  </div>

  <div className="relative mt-14 grid gap-6 lg:grid-cols-2 items-start max-w-5xl mx-auto">
    <Tier
      name="Creator"
      price="$15"
      cadence="/mo"
      blurb="For individual producers and developers integrating AI into their DAW workflows."
      cta="Get Creator"
      href={STUDIO_URL}
      features={[
        "Full API access for DAW integration",
        "Up to 3,000 model queries per month",
        "Access to all available tools and features",
        "Ideal for personal production",
        "Built for experimentation and small-scale projects",
      ]}
    />

    <Tier
      name="Studio / Label"
      price="Talk to sales"
      cadence="/mo"
      blurb="For professional studios, labels, and large-scale testing environments."
      popular={true}
      cta="Talk to sales"
      href={STUDIO_URL}
      features={[
        "Enterprise-grade API access",
        "Up to 1,500,000 model queries per month",
        "High-priority infrastructure and stability",
        "Designed for heavy usage and product testing",
        "Team-wide deployment support",
        "Suitable for multi-user studio and label operations",
      ]}
    />
  </div>
</section>

        {/* CTA */}
        <section className="relative mx-auto max-w-6xl px-6 py-20">
            <div className="relative overflow-hidden rounded-3xl win-pop px-8 py-16 text-center">
                <div className="win-glow" style={{top: "-100px", left: "50%", width: "500px", height: "360px", transform: "translateX(-50%)"}}/>
                <h2 className="relative text-3xl md:text-4xl max-w-2xl mx-auto">Ready to produce at AI speed?</h2>
                <p className="relative mt-4 text-gray max-w-lg mx-auto">Join the producers and labels building their next release with G-Production.</p>
                <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
                    <a href={STUDIO_URL} className="win-cta rounded-xl px-8 py-3.5 text-sm font-medium">Launch Studio</a>
                    <a href="#pricing" className="win-ghost rounded-xl px-8 py-3.5 text-sm font-medium text-bright">Compare plans</a>
                </div>
            </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-white/5 mt-10">
            <div className="mx-auto max-w-6xl px-6 py-12 grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
                <div className="flex flex-col gap-4">
                    <img src="/g-production.png" alt="G-Production" className="w-72"/>
                    <p className="text-sm text-shadow max-w-xs leading-relaxed">The AI Music Copilot for labels and producers. Create, edit, and scale — without sacrificing control.</p>
                </div>
                <div className="flex flex-col gap-3">
                    <span className="text-xs uppercase tracking-widest text-shadow">Product</span>
                    <NavLink href="#features" label="Features"/>
                    <NavLink href="#pricing" label="Pricing"/>
                    <NavLink href={STUDIO_URL} label="Launch Studio"/>
                </div>
                <div className="flex flex-col gap-3">
                    <span className="text-xs uppercase tracking-widest text-shadow">Company</span>
                    <NavLink href="#" label="About"/>
                    <NavLink href="#" label="Careers"/>
                    <NavLink href="#" label="Contact"/>
                </div>
                <div className="flex flex-col gap-3">
                    <span className="text-xs uppercase tracking-widest text-shadow">Legal</span>
                    <NavLink href="/privacy" label="Privacy"/>
                    <NavLink href="/imprint" label="Imprint"/>
                </div>
            </div>
            <div className="mx-auto max-w-6xl px-6 py-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs text-shadow">© 2026 G-Production. All rights reserved.</span>
                <span className="text-xs text-shadow">Built for music. Powered by AI.</span>
            </div>
        </footer>
    </div>
)
