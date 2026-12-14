export const voices = ['Kick', 'Snare', 'Hi-hat', 'Clave'] as const
export type Beat = boolean[][]
type Voice = (typeof voices)[number]

export function createDrums() {
  const audio = new AudioContext()
  const master = audio.createGain()
  master.gain.value = 0
  master.connect(audio.destination)

  const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate / 4), audio.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1

  function hit(voice: Voice, time = audio.currentTime) {
    const kick = voice === 'Kick'
    const snare = voice === 'Snare'
    const hat = voice === 'Hi-hat'
    const end = time + (kick ? 0.3 : snare ? 0.18 : 0.065)
    const envelope = audio.createGain()
    envelope.gain.setValueAtTime(kick ? 0.7 : snare ? 0.32 : 0.12, time)
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)
    envelope.connect(master)

    if (hat || snare) {
      const filter = audio.createBiquadFilter()
      filter.type = hat ? 'highpass' : 'bandpass'
      filter.frequency.value = hat ? 6600 : 1800
      const source = audio.createBufferSource()
      source.buffer = noise
      source.connect(filter).connect(envelope)
      source.start(time)
      source.stop(end)
    }
    if (!hat) {
      const tone = audio.createOscillator()
      tone.type = kick ? 'sine' : 'triangle'
      tone.frequency.setValueAtTime(kick ? 165 : snare ? 215 : 950, time)
      tone.frequency.exponentialRampToValueAtTime(kick ? 48 : snare ? 135 : 780, time + 0.055)
      tone.connect(envelope)
      tone.start(time)
      tone.stop(end)
    }
  }

  let clock: number | undefined
  let indicator: number | undefined

  function stop() {
    window.clearInterval(clock)
    window.clearTimeout(indicator)
  }

  return {
    hit,
    stop,
    output(muted: boolean) {
      master.gain.setTargetAtTime(muted ? 0 : 0.6, audio.currentTime, 0.006)
      return audio.resume()
    },
    play(read: () => { beat: Beat; bpm: number }, showStep: (index: number) => void) {
      stop()
      let step = 0
      let time = audio.currentTime
      function schedule() {
        if (time > audio.currentTime + 0.04) return
        const { beat, bpm } = read()
        time = Math.max(time, audio.currentTime)
        const current = step
        voices.forEach((voice, row) => {
          if (beat[row]?.[current]) hit(voice, time)
        })
        indicator = window.setTimeout(() => showStep(current), (time - audio.currentTime) * 1000)
        time += 15 / bpm
        step = (step + 1) % 16
      }
      clock = window.setInterval(schedule, 20)
      schedule()
    },
    close() {
      stop()
      void audio.close()
    }
  }
}
