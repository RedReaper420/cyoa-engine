import { projectVersion } from './engine.js'

const condition = (variable, op, value) => ({ id: variable + op, variable, op, value })
const change = (variable, op, value) => ({ id: variable + op, variable, op, value })
const choice = (id, label, target, effects = [], conditions = []) => ({ id, label, target, effects, conditions })
const scene = (id, title, text, choices = [], effect = 'none', rules = []) => ({
  id, title, text: [text], background: 'forest', effect, sprites: [], choices, rules,
})

export function fileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

async function demoAsset(id, name, filename) {
  const response = await fetch(new URL('../assets/' + filename, import.meta.url))
  if (!response.ok) throw new Error('Demo artwork')
  return { id, name, src: await fileAsDataURL(await response.blob()) }
}

export async function makeDemo() {
  const assets = await Promise.all([
    demoAsset('forest', 'Morning in the pines', 'hollow-trail.webp'),
    demoAsset('fox', 'Red fox', 'forest-fox.webp'),
  ])
  const listening = scene('listen', 'A Voice Among the Pines',
    'At first there is only wind. A fox steps out from between the pines and turns toward the hollow. Then a voice calls a name you recognize.', [
      choice('answer', 'Call back and follow the voice', 'bell', [change('resolve', 'add', 1)]),
      choice('camp', 'Look for a lantern at the campsite', 'camp'),
    ], 'cool')
  listening.sprites.push({ id: 'fox-at-the-trail', asset: 'fox', x: 78, size: 54, effect: 'cool', animation: 'fade' })
  return {
    format: 'cyoa-engine', version: projectVersion, title: 'The Hollow Trail', start: 'edge',
    assets,
    variables: [
      { id: 'resolve', name: 'Resolve', type: 'number', initial: 3, visible: true },
      { id: 'supplies', name: 'Supplies', type: 'number', initial: 2, visible: true },
      { id: 'lantern', name: 'Lantern', type: 'boolean', initial: false, visible: true },
    ],
    nodes: [
      scene('edge', 'The Forest Edge',
        'The pines part just enough to reveal a narrow trail. Somewhere beyond the mist, a bell rings once. The village behind you has already gone quiet.', [
          choice('follow', 'Follow the trail into the forest', 'fork'),
          choice('search', 'Search the abandoned campsite', 'camp'),
          choice('listen', 'Stay still and listen', 'listen'),
        ]),
      scene('fork', 'Where the Trail Divides',
        'Two paths diverge at the roots of an enormous pine. On the lower path, someone has left a line of small white stones. Higher up, a wooden bridge sways between the trees.', [
          choice('stones', 'Follow the white stones', 'bell', [change('resolve', 'add', 1)]),
          choice('bridge', 'Cross the wooden bridge', 'bridge', [change('resolve', 'subtract', 1)]),
          choice('return', 'Return to the forest edge', 'edge'),
        ], 'cool'),
      scene('camp', 'The Abandoned Camp',
        'A blanket lies folded by the ashes. At its edge you find a brass lantern, still warm to the touch. You lift it. A small flame stirs behind the glass.', [
          choice('leave', 'Take the lantern and follow the trail', 'fork'),
          choice('check', 'Check the source of the bell', 'bell'),
        ], 'sepia', [{ id: 'take-lantern', conditions: [], effects: [change('lantern', 'set', true)] }]),
      listening,
      scene('bridge', 'The Old Crossing',
        'The boards tremble under your boots. Halfway across, you wedge a bundle of supplies into a gap to quiet a loose plank. On the far side, a bell hangs at the entrance to a hollow.', [
          choice('walk', 'Approach the bell', 'bell'),
        ], 'dark', [{
          id: 'wedge', conditions: [condition('supplies', 'gt', 0)], effects: [change('supplies', 'subtract', 1)],
        }]),
      scene('bell', 'The Bell in the Hollow',
        'A bronze bell hangs above a stone arch. Behind it, the trail disappears into darkness. There is one fresh footprint in the mud, pointing in.', [
          choice('light', 'Raise the lantern and step through', 'light', [], [condition('lantern', 'eq', true)]),
          choice('ring', 'Ring the bell once', 'answer'),
          choice('back', 'Go back to the fork', 'fork'),
        ], 'dark'),
      scene('light', 'A Light on the Other Side',
        'The flame catches in a hundred brass lanterns hung among the trees. At the end of the path, a figure raises a hand. After all these years, someone has been expecting you.', [], 'sepia'),
      scene('answer', 'An Answer',
        'The bell sounds once. Far beyond the hollow, another bell answers. The rising mist opens just long enough for you to see the lights of home.', [], 'noir'),
    ],
  }
}
