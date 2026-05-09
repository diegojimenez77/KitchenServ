---
name: Aura Precision
colors:
  surface: '#f8f9fa'
  surface-dim: '#d9dadb'
  surface-bright: '#f8f9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f5'
  surface-container: '#edeeef'
  surface-container-high: '#e7e8e9'
  surface-container-highest: '#e1e3e4'
  on-surface: '#191c1d'
  on-surface-variant: '#4c4451'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f2'
  outline: '#7d7483'
  outline-variant: '#cec3d3'
  surface-tint: '#7b41b3'
  primary: '#2e0052'
  on-primary: '#ffffff'
  primary-container: '#4b0082'
  on-primary-container: '#ba7ef4'
  inverse-primary: '#ddb7ff'
  secondary: '#7846aa'
  on-secondary: '#ffffff'
  secondary-container: '#c994fe'
  on-secondary-container: '#572388'
  tertiary: '#191b29'
  on-tertiary: '#ffffff'
  tertiary-container: '#2e303f'
  on-tertiary-container: '#9798aa'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#f0dbff'
  primary-fixed-dim: '#ddb7ff'
  on-primary-fixed: '#2c0050'
  on-primary-fixed-variant: '#622599'
  secondary-fixed: '#f0dbff'
  secondary-fixed-dim: '#ddb8ff'
  on-secondary-fixed: '#2c0051'
  on-secondary-fixed-variant: '#5f2c90'
  tertiary-fixed: '#e1e1f5'
  tertiary-fixed-dim: '#c5c5d8'
  on-tertiary-fixed: '#191b29'
  on-tertiary-fixed-variant: '#444655'
  background: '#f8f9fa'
  on-background: '#191c1d'
  surface-variant: '#e1e3e4'
typography:
  headline-xl:
    fontFamily: Space Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 12px
  md: 24px
  lg: 48px
  xl: 80px
  container-max: 1280px
  gutter: 24px
---

## Brand & Style

This design system is engineered for **KitchenServ**, focusing on the intersection of heavy-duty industrial reliability and high-tier corporate professionalism. The brand persona is "The Silent Expert"—the person who arrives when things go wrong and restores order through technical mastery.

The visual language follows a **Corporate Modern** aesthetic. It prioritizes clarity, structural integrity, and a sense of "clinical" cleanliness. By blending the technical precision of industrial repair with a sophisticated purple-based palette, the system avoids the typical "grease and wrench" clichés, positioning the brand as a high-trust partner for luxury hotels, hospitals, and commercial chains. The UI uses generous whitespace and a rigid grid to evoke the organized nature of a professional kitchen.

## Colors

The palette is anchored by **Deep Purple (Royal Purple)**, a color that conveys authority and sophistication. This is paired with a crisp, sterile **White** to mirror the hygiene standards of commercial kitchens.

*   **Primary (Deep Purple):** Used for navigation, primary buttons, and authoritative headings. It represents the "Corporate" strength.
*   **Secondary (Amethyst):** Used for interactive states and iconography, providing a bridge between the deep primary and light backgrounds.
*   **Tertiary (Lavender):** Applied to subtle background washes, containers, and hover states to add depth without clutter.
*   **Neutral (Steel Gray):** A range of cool-toned grays used for borders and secondary text, subtly nodding to the stainless steel equipment the brand services.

## Typography

The typographic strategy balances technicality with readability. **Space Grotesk** is utilized for headlines; its geometric and slightly "engineered" letterforms reinforce the industrial repair context. Its unconventional apertures provide a modern, forward-thinking edge.

**Inter** is the workhorse for all body copy and UI labels. It was chosen for its exceptional legibility and neutral tone, ensuring that technical reports and service details are delivered without friction. We use tight tracking on headlines for a more "built" look and standard tracking on body text for maximum clarity.

## Layout & Spacing

This design system employs a **Fixed Grid** system for desktop (12 columns) and a fluid model for mobile. The layout is governed by an 8px base unit, ensuring a consistent rhythmic alignment across all components.

Layouts should favor high-contrast "blocks" of information. Content containers are generously padded (md to lg spacing) to ensure that the interface feels airy and premium, rather than cramped. Margin usage should be aggressive to create distinct "zones" for different service tiers or equipment categories.

## Elevation & Depth

To maintain a "high-trust" and corporate feel, the design system utilizes **Tonal Layers** rather than heavy drop shadows. Depth is communicated through:

1.  **Subtle Surface Offsets:** Different shades of light gray and lavender indicate hierarchy.
2.  **Low-Contrast Outlines:** Components like cards use a 1px solid border in a soft lavender-gray to define boundaries without adding visual weight.
3.  **High-Precision Shadows:** Where depth is critical (e.g., modals or primary action buttons), use a singular, very diffused shadow with a purple tint (`rgba(75, 0, 130, 0.08)`) to maintain brand cohesion.

## Shapes

The shape language is **Soft (0.25rem)**. This slight rounding takes the edge off the industrial "hardness" without appearing too playful or consumer-grade. It strikes a balance between the sharp corners of kitchen machinery and the approachable nature of a service provider. 

Buttons and input fields follow this consistent 4px radius. Larger containers (cards) may scale to `rounded-lg` (8px) to provide a softer frame for complex technical data.

## Components

### Buttons
*   **Primary:** Solid Deep Purple with white text. High contrast, bold weight.
*   **Secondary:** Ghost style with an Amethyst border and text. 
*   **State:** Hover states should transition to a slightly darker shade of purple with a subtle increase in border thickness.

### Input Fields
*   Fields should have a light neutral background (`#F8F9FA`) and a subtle 1px border.
*   On focus, the border transitions to Deep Purple with a soft lavender outer glow.

### Cards
*   Used for service packages and equipment status.
*   Cards utilize a "header-strip" of Deep Purple or Amethyst to categorize the information at a glance.

### Chips & Status Indicators
*   Crucial for repair status (e.g., "In Progress," "Fixed," "Urgent").
*   Use high-saturation accents (like a vibrant Amethyst) for active states, and muted lavender for completed or historical states.

### Additional Components
*   **The "Reliability Meter":** A custom progress bar component for service tracking, using a gradient from Lavender to Deep Purple.
*   **Technical Spec Tables:** Clean, alternate-row shading in neutral tones to help technicians and managers read equipment data rapidly.