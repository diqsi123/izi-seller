const flowAvailable = !!window.customElements?.get('number-flow')
const fractional = [0, 1, 2].map((n) => ({
  minimumFractionDigits: n,
  maximumFractionDigits: n,
}))
const clockFormat = { minimumIntegerDigits: 2, useGrouping: false }
const easeDigits = 'cubic-bezier(.22,.8,.24,1)'
// Cross 9 → 0 in one step. Avoid long spins when replacing a whole amount.
const shortRoll = {
  getDelta(next, old, digit) {
    const delta = next - old
    return Math.abs(delta) > digit.length / 2
      ? delta - Math.sign(delta) * digit.length
      : delta
  },
}
function rollingNumber(
  el,
  value,
  text,
  {
    format = fractional[0],
    prefix = '',
    suffix = '',
    timer = false,
    duration,
  } = {},
) {
  if (el.textContent === text) return
  if (!flowAvailable || value == null || quietMotion()) {
    el.textContent = text
    return
  }
  let counter = el.querySelector('number-flow')
  if (!counter) {
    counter = document.createElement('number-flow')
    const typing = el.classList.contains('money-mirror')
    duration ??= typing ? 160 : 240
    counter.locales = 'ru-RU'
    counter.transformTiming = { duration, easing: easeDigits }
    counter.spinTiming = { duration, easing: easeDigits }
    counter.opacityTiming = { duration: typing ? 95 : 140, easing: 'ease-out' }
    if (timer) {
      counter.trend = -1
      counter.digits = { 1: { max: 5 } }
    } else counter.plugins = [shortRoll]
    el.replaceChildren(counter)
  }
  counter.format = format
  counter.numberPrefix = prefix
  counter.numberSuffix = suffix
  counter.textContent = text
  counter.update(value)
  return counter
}
