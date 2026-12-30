---
name: "Aura Dental — Clean Clinical Luxury"
description: "Mobile-first Telegram Mini App design system for Aura Dental, pairing warm alabaster surfaces, pure white floating cards, and deep emerald teal accents."
---

## Overview

Aura Dental embodies **Clean Clinical Luxury**—a calm, high-trust digital clinic experience tailored for a mobile Telegram Mini App. Rather than relying on sterile hospital blues, the interface uses warm alabaster surfaces, crisp white floating cards, generous whitespace, and a deep emerald teal anchor with soft mint highlights. Every interaction feels unhurried, reassuring, and effortless for patients booking dental care in seconds.

## Colors

The palette pairs warm off-white alabaster (`#F7F8FA`) and pure white (`#FFFFFF`) cards with Deep Emerald Teal (`#0F4C5C`) as the primary brand anchor and Soft Mint (`#14B8A6`) for subtle highlights, active states, and clinical freshness.

- **Primary (`#0F4C5C`):** Used for primary CTAs, selected states, and high-emphasis brand moments with crisp white (`#FFFFFF`) foregrounds.
- **Mint Highlight (`#14B8A6`) & Secondary (`#006B5F`):** `#14B8A6` provides soft mint accents, progress indicators, and subtle highlights; `#006B5F` ensures WCAG AA contrast for mint-tinted text and icons on light surfaces.
- **Surfaces:** Warm alabaster (`#F7F8FA`) forms the canvas ground, while pure white (`#FFFFFF`) floating cards create clean elevation without heavy borders.

```yaml
colors:
  emerald-teal: "#0F4C5C"
  mint-highlight: "#14B8A6"
  mint-tint: "#ECFDF9"
  star-gold: "#F59E0B"
  success: "#0D9488"
  on-success: "#1D1D1D"
  success-container: "#CCFBF1"
  on-success-container: "#003731"
  light:
    primary: "#0F4C5C"
    on-primary: "#FFFFFF"
    primary-container: "#DCF5FF"
    on-primary-container: "#003542"
    secondary: "#006B5F"
    on-secondary: "#FFFFFF"
    secondary-container: "#D1FAF3"
    on-secondary-container: "#003731"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7F8FA"
    on-background: "#111827"
    surface: "#F7F8FA"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F4F7"
    surface-container: "#E9ECF0"
    surface-container-high: "#E1E5EA"
    on-surface: "#111827"
    on-surface-variant: "#52606D"
    outline: "#7B8794"
    outline-variant: "#E2E8F0"
  dark:
    primary: "#4FDBC8"
    on-primary: "#003542"
    primary-container: "#0F4C5C"
    on-primary-container: "#DCF5FF"
    secondary: "#25BFAD"
    on-secondary: "#003731"
    secondary-container: "#005048"
    on-secondary-container: "#B4FFF1"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0F1416"
    on-background: "#F1F5F9"
    surface: "#0F1416"
    surface-container-lowest: "#171E21"
    surface-container-low: "#1E272B"
    surface-container: "#263136"
    surface-container-high: "#303D43"
    on-surface: "#F1F5F9"
    on-surface-variant: "#94A3B8"
    outline: "#64748B"
    outline-variant: "#2A363B"
```

## Typography

A crisp dual-sans pairing built for mobile legibility in Uzbek (Latin script): **Plus Jakarta Sans** brings geometric warmth and precision to greetings, screen titles, and card headers, while **Inter** handles body copy, metadata, prices, and form inputs with `tabular-nums` alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

Designed mobile-first for a `390px` Telegram Mini App viewport. Content sits within a `20px` horizontal page margin with generous vertical breathing room (`20px`–`24px` between sections) and `12px`–`16px` gaps inside cards. Bottom navigation bars and sticky primary CTA docks sit cleanly above the bottom safe area with matching bottom scroll padding on `<main>`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy is achieved through subtle tonal contrast (`#FFFFFF` cards floating on `#F7F8FA` alabaster) paired with ultra-soft, diffused ambient shadows (`0 8px 24px -6px rgba(15, 76, 92, 0.06)`) rather than heavy borders. Selected states use a crisp `2px` Deep Emerald Teal (`#0F4C5C`) ring and a faint mint-tinted surface.

## Shapes

Generous, friendly clinical geometry with `20px` to `24px` rounded corners on primary cards and sheets, `16px` on inner tiles and time-slot pills, and full pill radii (`9999px`) for category filters, status badges, and avatars.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp, calm, and immediate. Tap feedback, pill selection, and button states settle within `150ms` using a smooth ease-out curve, while cards and bottom sheets transition with a gentle deceleration. Nothing bounces or loops distractingly.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Language:** All visible UI copy, buttons, labels, and navigation items are written in natural, polite Uzbek (Latin script), using proper apostrophes (`o‘`, `g‘`, `’`).
- **Tone:** Warm, reassuring, and refined—concise clinical clarity without jargon.
- **Formatting:** Prices use space-separated thousands followed by `so‘m` (e.g., `350 000 so‘m`); durations use `daq` (e.g., `45 daq`); ratings use `★` with review counts (`4.9 ★ (128 ta sharh)`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
