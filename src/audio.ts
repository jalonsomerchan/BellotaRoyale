import { Howl } from 'howler'
import { ui } from './save'
const sounds = ['card', 'hit', 'alert', 'win'].map(
  (name) => new Howl({ src: ['/' + name + '.wav'] }),
)
export function sound(i: number) {
  const v = ui.getState().p.volume
  if (v) {
    sounds[i].volume(v)
    sounds[i].play()
  }
}
