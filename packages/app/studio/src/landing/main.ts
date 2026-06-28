import "../styles/index.css"
import "./landing.css"
import {Landing} from "./Landing"

document.documentElement.classList.add("win-landing")
document.title = "G-Production — AI Music Copilot"
document.body.appendChild(Landing())

const revealables = Array.from(document.querySelectorAll(".win-reveal"))
const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
        if (entry.isIntersecting) {
            entry.target.classList.add("in")
            observer.unobserve(entry.target)
        }
    }
}, {threshold: 0.12, rootMargin: "0px 0px -8% 0px"})
revealables.forEach(element => observer.observe(element))
