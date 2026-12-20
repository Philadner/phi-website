import { sectors } from './town'
import { eventFor, events, letters, type Game } from './engine'
import { incidents, type Incident } from './incidents'

export type SetName = 'court' | 'studio' | 'den' | 'garage' | 'park' | 'office' | 'campaign'
type Line = [Exclude<SetName, 'office' | 'campaign'>, string]
const reports: Record<Incident, Line> = {
  wallpaper: ['den', 'Someone changed the wallpaper. It wants our bank details.'],
  pages: ['den', 'Three pages of the handbook just blew out the window.'],
  usb: ['den', 'Found this USB in the car park. Shall we risk it?'],
  patch: ['garage', 'I can take one machine apart before the next wave. Pick one.'],
  hoax: ['studio', 'They want the money now. Our other Oscar is checking the story.'],
  fish: ['studio', 'Hassan’s goldfish is swimming away with the entire ticket budget.'],
  inbox: ['den', 'The inbox is filling up faster than I can delete it!'],
  decoy: ['den', 'Two identical medical bags. Zoom in. One address is wrong.'],
  shake: ['den', 'The glitch only tracks you when you stand still. Keep dashing.'],
  prank: ['den', 'They changed my desktop. And somehow your map.'],
  lock: ['den', 'Repairs are locked! Copy those three symbols.'],
  spread: ['den', 'The bug just jumped to the house next door. Find the first one!'],
  eye: ['den', 'That eye is broadcasting your location. Lose it by the sea.'],
  tomato: ['garage', 'I grew this tomato myself. It’s absolutely furious.'],
  cheese: ['garage', 'I put grilled cheese on your boots. Try a dash.'],
  caramel: ['garage', 'Keep the wrapper. It’s stickier than anything in this workshop.'],
  fire: ['studio', 'A house is on fire! Give the crew four clear seconds.'],
  blue: ['studio', 'Tonight only, everything blue is worth double.'],
  echo: ['studio', 'Haven’t we done this report before? We will tomorrow.'],
  trolls: ['studio', 'Two trolls are escorting a very angry man into town.'],
  giant: ['studio', 'Oscar, zoom out. No, the camera is fine. He’s growing.'],
  source: ['den', 'They’re all linked. Take out the one glowing in the middle.'],
  teddy: ['studio', 'A bear has been found. One very small constituent wants him back.'],
  exit: ['garage', 'See that emergency exit? It sucks everything towards the beach.'],
  keepsake: ['court', 'Deliver this parcel intact. Both hands on it, please.'],
  pairs: ['studio', 'The river is rising! Get the animals together in pairs.'],
  ark: ['garage', 'I have plans for a three-storey boat. Just need the scrap.'],
  shelter: ['court', 'We need a shelter. Which side of town will take them in?'],
  rivers: ['studio', 'Four rivers, one full of gold. Oscar has already left the studio.'],
  babel: ['studio', 'Our translators have gone missing. Follow the symbols.'],
  salt: ['garage', 'Put the decoy down. When they turn around, it all turns to salt.'],
  ladder: ['garage', 'Two roofs, one very long ladder. Try the shortcut.'],
  vines: ['studio', 'Three vines are holding back a very large grape.'],
  plenty: ['court', 'Put a fifth away today. You’ll thank me in seven days.'],
  crown: ['court', 'The crown is getting heavy. Who’s next?'],
  tiny: ['park', 'Bombs do nothing to the little one. Try throwing a zombie.'],
  print: ['den', 'The supply crate wants a fingerprint. Copy the pattern.'],
  eco: ['studio', 'No farm, no flour. No mill, no bread. Keep all three standing.'],
  water: ['studio', 'Someone is walking on water. And taking all the tickets.'],
  ai: ['court', 'The computer predicts a raid. Shall we check its evidence this time?'],
  speech: ['court', 'My speech is in three different streets. Find it before I go on.'],
  express: ['garage', 'I promised delivery in twelve seconds. Starting now!'],
  swap: ['court', 'Kline and Guni can move the damage onto a stronger doorstep.'],
  spin: ['park', 'Twenty hits. Then we let every ball fly at once.'],
  crowd: ['park', 'Listen to them! Every basket makes the next one hit harder.'],
  contract: ['park', 'Three baskets is the bare minimum. Give me four and we have a deal.'],
  short: ['den', 'One more Short? The last one covered half the screen.'],
  edit: ['den', 'I need three clips. One repair, one throw and one ridiculous shot.'],
  expert: ['den', 'I can crack this puzzle for you. The repairs will have to wait.'],
  modem: ['den', 'We have one phone line. Missiles or house calls?'],
  library: ['den', 'I finally got the server running. We can share boosts now!'],
  flip: ['park', 'Land the bottle and I’ll give you your next wall kit back.'],
  saga: ['park', 'Save the vines, answer the door, then take the shot. In that order.'],
  evidence: ['court', 'Another forecast. This time bring me proof from the doorstep.'],
  network: ['den', 'That USB just infected my dispatch computer. Again.'],
  relief: ['garage', 'There are people under that floating roof. Get them to the shelter.'],
  school: ['den', 'Bring your own device. Yes, even the entire console.'],
  reserve: ['court', 'We can spend our reserve on repairs, or bank it for tomorrow.'],
}
export type Beat = { set?: SetName; who: string; line: string; actor: number; seconds: number }
export type Story = { set: SetName; heading: string; beats: Beat[] }
const say = (who: string, line: string, actor = 0, seconds = 2.45): Beat => ({ who, line, actor, seconds })
const presenters = { court: 'The judge', den: 'Gerrard', studio: 'Oscar', garage: 'Gerrard', park: 'Coach' }
const ad: Beat = { ...say('Republican Party', 'We’re going to build the walls.', 0, 2.4), set: 'campaign' }
function results(g: Game): Beat[] {
  const loss = g.flips.find((i) => g.city[i].republican)
  const gain = g.flips.find((i) => !g.city[i].republican)
  const report =
    loss !== undefined
      ? sectors[loss].name + ' goes Republican!'
      : gain !== undefined
        ? 'You won back ' + sectors[gain].name + '!'
        : g.result === 10
          ? 'Hung council! You stay in office.'
          : 'The votes are in.'
  const rounds = g.city.reduce((total, district) => total + district.rounds, 0)
  const count = g.result + ' for ' + g.party + ', ' + (sectors.length - g.result) + ' Republican.'
  const bulletin: Beat = { ...say('Oscar', report + ' ' + count, 0, 3.45), set: 'studio' }
  const news = [bulletin]
  if (rounds) {
    const sponsored = rounds === 1 ? 'One round of Bovril' : rounds + ' rounds of Bovril'
    news.push({
      ...say('Also Oscar', sponsored + ' served under fire. The mug vote is up.', 1, 2.65),
      set: 'studio',
    })
  }
  if (g.night === 1 || loss !== undefined || g.phase === 'over') news.push(ad)
  return news
}
export function script(g: Game): Story | null {
  if (g.cutaway && g.incident.key) {
    const [set, line] = reports[g.incident.key]
    return { set, heading: incidents[g.incident.key].title, beats: [say(presenters[set], line, 0, 3.6)] }
  }
  switch (g.phase) {
    case 'trial':
      return {
        set: 'court',
        heading: 'The village v. Jay',
        beats: [
          say('The judge', 'Jay, where were you when Wall Street crashed?'),
          say('Jay', 'Out. Apparently that’s Exhibit A.', 1, 2),
          say(
            'The judge',
            g.alibi
              ? 'Someone checked your doorstep. Jury, we have an alibi.'
              : 'The smartest AI on Earth says you did it. Jury?',
            0,
            2.35,
          ),
        ],
      }
    case 'mail':
      return {
        set: 'den',
        heading: 'Town hall  •  Computer room',
        beats: [
          say(letters[g.letter][0], letters[g.letter][1], 1, 3.35),
          say('Gerrard', 'Three scrap if we risk a Trojan. Or I can report it.', 0, 2),
        ],
      }
    case 'vote':
      if (g.enacted.length) return { set: 'office', heading: 'Government office', beats: [] }
      return {
        set: 'office',
        heading: 'Government office',
        beats: [
          ...results(g),
          say(
            'The clerk',
            g.renewal
              ? 'Pick one department for a fresh round of funding.'
              : g.disaster
                ? g.disaster + ' hurt us. Which law do we put through?'
                : g.lawLimit === 4
                  ? 'A clean sweep! We can pass four laws today.'
                  : g.lawLimit === 2
                    ? 'A landslide! We can pass two laws today.'
                    : 'One new law. Which voters are we winning back?',
            0,
            2.55,
          ),
        ],
      }
    case 'workshop':
      return {
        set: 'garage',
        heading: 'Gerrard’s garage  •  Day ' + (g.night + 1),
        beats: [
          ...(!g.offers.length ? results(g) : []),
          say(
            'Gerrard',
            'They’re heading for ' + sectors[g.nextSector].name + '. I can take repair jobs from here.',
            0,
            2.65,
          ),
        ],
      }
    case 'over':
      return {
        set: 'studio',
        heading: 'Breaking news  •  Day ' + g.night,
        beats: [...results(g), say('Also Oscar', g.party + ' has been voted out.', 1)],
      }
    default:
      return null
  }
}
export function shotAt(story: Story, seconds: number) {
  let index = 0
  while (index < story.beats.length && seconds >= story.beats[index].seconds) {
    seconds -= story.beats[index].seconds
    index++
  }
  return { index, beat: story.beats[index], seconds }
}
export function forecast(g: Game) {
  return events[eventFor(g.night + 1)][0]
}
