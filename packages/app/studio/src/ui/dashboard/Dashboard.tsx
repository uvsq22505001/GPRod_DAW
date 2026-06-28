import css from "./Dashboard.css?inline"
import {Lifecycle} from "@opendaw/lib-std"
import {createElement, LocalLink} from "@opendaw/lib-jsx"
import {StudioService} from "@/service/StudioService.ts"
import {Html} from "@opendaw/lib-dom"
import {Resources} from "@/ui/dashboard/Resources"
import {DemoProjects} from "@/ui/dashboard/DemoProjects"

const className = Html.adoptStyleSheet(css, "Dashboard")

type Construct = {
    lifecycle: Lifecycle
    service: StudioService
}

export const Dashboard = ({lifecycle, service}: Construct) => {
    return (
        <div className={className}>
            <article>
                <h1>Welcome to G-Production Studio</h1>
                <h2>Your AI Music Copilot — create, edit, and scale, without losing control</h2>
                <p style={{margin: "0.5em 0 0 0"}}>
                    G-Production helps labels and producers move faster by automating the tedious parts of
                    production while keeping every creative decision in your hands. Start from a demo
                    below or open a blank project — no login required, and your work stays
                    private (<LocalLink href="/privacy">data privacy</LocalLink>).
                </p>
                <div className="columns">
                    <DemoProjects lifecycle={lifecycle} service={service}/>
                    <Resources lifecycle={lifecycle} service={service}/>
                </div>
                <p style={{marginTop: "3em", fontSize: "11px", textAlign: "center"}}>
                    G-Production — AI Music Copilot for labels &amp; producers. Built for music, powered by AI.
                </p>
            </article>
        </div>
    )
}