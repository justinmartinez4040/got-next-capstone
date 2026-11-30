import { useId } from 'react'

// A thin line of text running around a circle; it slowly rotates (CSS).
// Decorative only, so screen readers skip it.
export default function DiscRing({ text }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className="disc-ring" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs>
        <path id={`ring-${id}`} d="M100,100 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0" />
      </defs>
      <text>
        <textPath href={`#ring-${id}`} startOffset="0" textLength="548" lengthAdjust="spacing">{text}</textPath>
      </text>
    </svg>
  )
}
