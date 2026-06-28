import {createElement} from "@opendaw/lib-jsx"
import {Lifecycle} from "@opendaw/lib-std"
import {Events} from "@opendaw/lib-dom"
import {Colors} from "@opendaw/studio-enums"

type Construct = { lifecycle: Lifecycle }

const RESPONSE = {
    heading: "Got you",
    intro: "Dark Lo-fi is a subgenre characterized by a dark, atmospheric, and introspective sound. Its key characteristics include:",
    bullets: [
        "Slow to moderate tempo (typically 60–90 BPM)",
        "Dark, melancholic mood, I propose you to change this notes",
        "Add this saturation and this deep, warm bass",
        "You can maybe change you orchestral piano to an atmospheric synths and pads with long reverb and spacious effects"
    ]
}

export const AiSidebar = ({lifecycle}: Construct) => {
    const messages: HTMLElement = (
        <div style={{
            flex: "1 1 0", overflowY: "auto", display: "flex", flexDirection: "column",
            gap: "0.75em", padding: "0.85em", fontSize: "0.8rem", lineHeight: "1.45"
        }}/>
    )
    const scrollToBottom = (): void => {messages.scrollTop = messages.scrollHeight}
    const userBubble = (text: string): HTMLElement => (
        <div style={{
            alignSelf: "end", maxWidth: "85%", padding: "0.5em 0.7em", borderRadius: "0.7em 0.7em 0.2em 0.7em",
            background: "var(--color-brand)", color: "#14121f", whiteSpace: "pre-wrap"
        }}>{text}</div>
    )
    const applyRow = (): HTMLElement => {
        const note: HTMLElement = <span style={{fontSize: "0.72rem", color: Colors.shadow.toString()}}/>
        const applyButton: HTMLButtonElement = <button>Apply to timeline</button>
        applyButton.style.cssText = "padding:0.4em 0.8em;border-radius:0.45em;border:none;cursor:pointer;"
            + "font:inherit;font-size:0.72rem;color:#14121f;background:var(--color-brand);"
        applyButton.onclick = () => {
            applyButton.disabled = true
            applyButton.textContent = "✓ Applied to timeline"
            applyButton.style.background = "rgba(255,255,255,0.12)"
            applyButton.style.color = "var(--color-bright)"
            applyButton.style.cursor = "default"
            note.textContent = "Mock — 4 changes staged on your piano track."
            scrollToBottom()
        }
        const row: HTMLElement = <div style={{display: "flex", alignItems: "center", gap: "0.6em", marginTop: "0.5em"}}/>
        row.append(applyButton, note)
        return row
    }
    const assistantBubble = (): HTMLElement => {
        const bubble: HTMLElement = (
            <div style={{
                alignSelf: "start", maxWidth: "92%", padding: "0.6em 0.75em",
                borderRadius: "0.7em 0.7em 0.7em 0.2em", background: "var(--color-panel-background-bright)",
                border: "1px solid rgba(255,255,255,0.07)", color: "var(--color-bright)"
            }}/>
        )
        const list: HTMLElement = <ul style={{margin: "0.5em 0 0 0", paddingLeft: "1.1em", display: "flex", flexDirection: "column", gap: "0.3em"}}/>
        RESPONSE.bullets.forEach(text => list.append(<li>{text}</li>))
        bubble.append(
            <div style={{fontWeight: "600", color: "var(--color-brand-bright)", marginBottom: "0.35em"}}>{RESPONSE.heading}</div>,
            <div style={{color: Colors.gray.toString()}}>{RESPONSE.intro}</div>,
            list,
            applyRow()
        )
        return bubble
    }
    const thinkingBubble = (): HTMLElement => (
        <div style={{alignSelf: "start", padding: "0.5em 0.75em", borderRadius: "0.7em", color: Colors.shadow.toString(), fontStyle: "italic"}}>
            Thinking…
        </div>
    )
    const send = (): void => {
        const text = textArea.value.trim()
        if (text.length === 0) {return}
        messages.append(userBubble(text))
        textArea.value = ""
        scrollToBottom()
        const thinking = thinkingBubble()
        messages.append(thinking)
        scrollToBottom()
        window.setTimeout(() => {
            thinking.remove()
            messages.append(assistantBubble())
            scrollToBottom()
        }, 2600)
    }
    const textArea: HTMLTextAreaElement = (
        <textarea className="default" rows={3}
                  style={{width: "100%", resize: "none", fontFamily: "inherit", fontSize: "0.8rem"}}
                  placeholder="e.g. I want more dark lofi energy… propose a lead bass or parameters for my piano melody"/>
    )
    const sendButton: HTMLButtonElement = <button>Send</button>
    sendButton.style.cssText = "padding:0.45em 0.9em;border-radius:0.45em;border:none;cursor:pointer;"
        + "font:inherit;font-size:0.78rem;color:#14121f;background:var(--color-brand);"
    sendButton.onclick = () => send()
    const panel: HTMLElement = (
        <div className="hidden" style={{
            position: "fixed", top: "3.5em", right: "0", bottom: "1.6em", width: "22rem",
            display: "flex", flexDirection: "column", pointerEvents: "auto", zIndex: "40",
            background: "var(--color-panel-background)", borderLeft: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "-12px 0 40px -24px rgba(0,0,0,0.8)"
        }}>
            <div style={{
                display: "flex", alignItems: "center", gap: "0.5em", padding: "0.7em 0.85em",
                borderBottom: "1px solid rgba(255,255,255,0.07)", color: "var(--color-brand)"
            }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style={{width: "1.1em", height: "1.1em"}}>
                    <path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>
                    <path d="M12 8.5 13.4 12 12 15.5 10.6 12Z"/>
                </svg>
                <span style={{fontWeight: "600", color: "var(--color-bright)"}}>AI Copilot</span>
                <div style={{flex: "1 0 0"}}/>
                <button onclick={() => {panel.classList.add("hidden"); launcher.classList.remove("hidden")}}
                        style={{background: "none", border: "none", color: "var(--color-shadow)", cursor: "pointer", fontSize: "1rem"}}>×</button>
            </div>
            {messages}
            <div style={{display: "flex", flexDirection: "column", gap: "0.5em", padding: "0.7em 0.85em", borderTop: "1px solid rgba(255,255,255,0.07)"}}>
                {textArea}
                <div style={{display: "flex", justifyContent: "end"}}>{sendButton}</div>
            </div>
        </div>
    )
    const launcher: HTMLElement = (
        <button onclick={() => {panel.classList.remove("hidden"); launcher.classList.add("hidden")}}
                style={{
                    position: "fixed", right: "1rem", bottom: "3rem", pointerEvents: "auto", zIndex: "40",
                    display: "flex", alignItems: "center", gap: "0.4em", padding: "0.55em 0.9em",
                    borderRadius: "2em", border: "none", cursor: "pointer", font: "inherit", fontSize: "0.8rem",
                    color: "#14121f", background: "var(--color-brand)", boxShadow: "0 8px 24px -8px rgba(0,0,0,0.6)"
                }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style={{width: "1em", height: "1em"}}>
                <path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>
                <path d="M12 8.5 13.4 12 12 15.5 10.6 12Z"/>
            </svg>
            AI Copilot
        </button>
    )
    lifecycle.own(Events.subscribe(textArea, "keydown", (event: KeyboardEvent) => {
        if (event.key === "Enter" && !event.shiftKey) {event.preventDefault(); send()}
    }))
    messages.append(
        <div style={{alignSelf: "start", color: Colors.shadow.toString(), fontSize: "0.78rem"}}>
            Tell me the vibe you want and I'll suggest changes you can apply to your project.
        </div>
    )
    const root: HTMLElement = <div style={{position: "fixed", inset: "0", pointerEvents: "none", zIndex: "40"}}/>
    root.append(panel, launcher)
    return root
}
