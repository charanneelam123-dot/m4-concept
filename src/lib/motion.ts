import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CustomEase } from 'gsap/CustomEase'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, CustomEase, useGSAP)

/** The one easing curve used everywhere: cubic-bezier(0.22, 1, 0.36, 1). */
export const EASE = CustomEase.create('precision', '0.22,1,0.36,1')
gsap.defaults({ ease: EASE, duration: 0.7 })

export { gsap, ScrollTrigger, useGSAP }

if (import.meta.env.DEV) Object.assign(window, { __ST: ScrollTrigger, __gsap: gsap })
