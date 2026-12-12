import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Instagram, MessageCircle, PackageCheck, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { StoreSettings } from '../data/defaults'
import type { Product } from '../lib/catalog'
import { brl, usd } from '../lib/pricing'
import { whatsappLink } from '../lib/settings'

function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useReducedMotion()
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: reduced ? 0 : 0.55, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
}


function OrbitalRings() {
  return <div className="hero-orbit-stage" aria-hidden="true">
    <svg className="hero-orbit-svg" viewBox="0 0 520 520" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
      <ellipse cx="260" cy="258" rx="220" ry="93" transform="rotate(-27 260 258)" stroke="#D9B66F" strokeOpacity=".48" strokeWidth="1.1"/>
      <ellipse cx="260" cy="258" rx="238" ry="122" transform="rotate(58 260 258)" stroke="#D4AF37" strokeOpacity=".24" strokeWidth=".9"/>
      <ellipse cx="260" cy="258" rx="184" ry="151" transform="rotate(-12 260 258)" stroke="#E8CE91" strokeOpacity=".3" strokeWidth=".9"/>
      <path d="M64 300C112 112 356 57 454 196" stroke="#E8C77F" strokeOpacity=".38" strokeWidth="1.1" strokeLinecap="round"/>
      <ellipse cx="260" cy="258" rx="211" ry="75" transform="rotate(18 260 258)" stroke="#E5C158" strokeOpacity=".24" strokeWidth=".85"/>
      <path d="M102 355C181 421 351 423 430 318" stroke="#D9B66F" strokeOpacity=".34" strokeWidth="1" strokeLinecap="round"/>
    </svg>
  </div>
}

function HomeIntro({ onFinish }: { onFinish: () => void }) {
  const reduced = useReducedMotion()
  useEffect(() => {
    const timer = window.setTimeout(onFinish, reduced ? 650 : 1900)
    return () => window.clearTimeout(timer)
  }, [onFinish, reduced])
  return <div className={reduced ? "page-intro page-intro-reduced" : "page-intro"} role="status" aria-label="Matos Alta Perfumaria">
    <div className="page-intro-mark">M<span>A</span></div>
    <span className="page-intro-rule" />
    <strong>MATOS</strong>
    <small>ALTA PERFUMARIA</small>
  </div>
}


