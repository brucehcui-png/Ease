import type { Illustration } from './categories'
import crewneckTee from '../assets/illustrations/t-shirts.svg'
import vNeckTee from '../assets/illustrations/v-neck-tee.svg'
import scoopNeckTank from '../assets/illustrations/scoop-neck-tank.svg'
import longSleeveHenley from '../assets/illustrations/long-sleeve-henley.svg'
import buttonUpShirt from '../assets/illustrations/shirts.svg'
import collaredBlouse from '../assets/illustrations/collared-blouse.svg'
import poloShirt from '../assets/illustrations/polo-shirt.svg'
import ribbedSweater from '../assets/illustrations/sweaters.svg'
import vNeckCardigan from '../assets/illustrations/v-neck-cardigan.svg'
import pulloverHoodie from '../assets/illustrations/pullover-hoodie.svg'
import crewneckSweatshirt from '../assets/illustrations/crewneck-sweatshirt.svg'
import tailoredTrousers from '../assets/illustrations/pants.svg'
import taperedChinos from '../assets/illustrations/tapered-chinos.svg'
import cargoPants from '../assets/illustrations/cargo-pants.svg'
import straightLegJeans from '../assets/illustrations/jeans.svg'
import slimFitJeans from '../assets/illustrations/slim-fit-jeans.svg'
import balloonJeans from '../assets/illustrations/balloon-jeans.svg'
import casualShorts from '../assets/illustrations/shorts.svg'
import tailoredBermudaShorts from '../assets/illustrations/tailored-bermuda-shorts.svg'
import aLineMidiSkirt from '../assets/illustrations/skirts.svg'
import aLineMidiDress from '../assets/illustrations/a-line-midi-dress.svg'
import utilityJumpsuit from '../assets/illustrations/utility-jumpsuit.svg'
import choreJacket from '../assets/illustrations/chore-jacket.svg'
import lightweightBomber from '../assets/illustrations/bomber-jacket.svg'
import denimTruckerJacket from '../assets/illustrations/denim-trucker-jacket.svg'
import hoodedRaincoat from '../assets/illustrations/hooded-raincoat.svg'
import tailoredOvercoat from '../assets/illustrations/tailored-overcoat.svg'
import hanger from '../assets/illustrations/hanger.svg'

/**
 * Every drawing in the app, keyed by name. Sizes are the drawings at one shared
 * scale, so garments keep their real proportions to each other.
 */
export const ART = {
  'crewneck-tee': { src: crewneckTee, width: 86, height: 88, look: 'crewneck tee' },
  'v-neck-tee': { src: vNeckTee, width: 86, height: 87, look: 'v-neck tee' },
  'scoop-neck-tank': { src: scoopNeckTank, width: 62, height: 91, look: 'scoop-neck tank top' },
  'long-sleeve-henley': { src: longSleeveHenley, width: 92, height: 92, look: 'long-sleeve henley' },
  'button-up-shirt': { src: buttonUpShirt, width: 89, height: 99, look: 'button-up shirt' },
  'collared-blouse': { src: collaredBlouse, width: 88, height: 91, look: 'collared blouse' },
  'polo-shirt': { src: poloShirt, width: 84, height: 90, look: 'polo shirt' },
  'ribbed-sweater': { src: ribbedSweater, width: 92, height: 91, look: 'ribbed sweater' },
  'v-neck-cardigan': { src: vNeckCardigan, width: 91, height: 85, look: 'v-neck cardigan' },
  'pullover-hoodie': { src: pulloverHoodie, width: 94, height: 101, look: 'pullover hoodie' },
  'crewneck-sweatshirt': { src: crewneckSweatshirt, width: 93, height: 92, look: 'crewneck sweatshirt' },
  'tailored-trousers': { src: tailoredTrousers, width: 52, height: 106, look: 'tailored trousers' },
  'tapered-chinos': { src: taperedChinos, width: 55, height: 104, look: 'tapered chinos' },
  'cargo-pants': { src: cargoPants, width: 52, height: 100, look: 'cargo pants' },
  'straight-leg-jeans': { src: straightLegJeans, width: 53, height: 106, look: 'straight-leg jeans' },
  'slim-fit-jeans': { src: slimFitJeans, width: 43, height: 100, look: 'slim-fit jeans' },
  'balloon-jeans': { src: balloonJeans, width: 66, height: 99, look: 'balloon-leg jeans' },
  'casual-shorts': { src: casualShorts, width: 86, height: 75, look: 'casual shorts' },
  'tailored-bermuda-shorts': { src: tailoredBermudaShorts, width: 74, height: 74, look: 'tailored bermuda shorts' },
  'a-line-midi-skirt': { src: aLineMidiSkirt, width: 77, height: 98, look: 'a-line midi skirt' },
  'a-line-midi-dress': { src: aLineMidiDress, width: 63, height: 106, look: 'a-line midi dress' },
  'utility-jumpsuit': { src: utilityJumpsuit, width: 58, height: 110, look: 'utility jumpsuit' },
  'chore-jacket': { src: choreJacket, width: 99, height: 95, look: 'chore jacket' },
  'lightweight-bomber': { src: lightweightBomber, width: 91, height: 86, look: 'lightweight bomber jacket' },
  'denim-trucker-jacket': { src: denimTruckerJacket, width: 86, height: 85, look: 'denim trucker jacket' },
  'hooded-raincoat': { src: hoodedRaincoat, width: 81, height: 103, look: 'hooded raincoat' },
  'tailored-overcoat': { src: tailoredOvercoat, width: 85, height: 102, look: 'tailored overcoat' },
} satisfies Record<string, Illustration>

export type ArtKey = keyof typeof ART

/** Shown on categories the user adds themselves. */
export const HANGER: Illustration = { src: hanger, width: 87, height: 52 }

/**
 * The pieces each category starts with, one per drawing, in order:
 * "T-shirt No.1" is the crewneck tee, "T-shirt No.2" the v-neck tee…
 */
export const STARTER_ART: Record<string, ArtKey[]> = {
  't-shirts': ['crewneck-tee', 'v-neck-tee', 'scoop-neck-tank', 'polo-shirt'],
  shirts: ['button-up-shirt', 'collared-blouse', 'long-sleeve-henley'],
  sweaters: ['ribbed-sweater', 'v-neck-cardigan', 'pullover-hoodie', 'crewneck-sweatshirt'],
  pants: ['tailored-trousers', 'tapered-chinos', 'cargo-pants'],
  jeans: ['straight-leg-jeans', 'slim-fit-jeans', 'balloon-jeans'],
  shorts: ['casual-shorts', 'tailored-bermuda-shorts'],
  skirts: ['a-line-midi-skirt'],
  dresses: ['a-line-midi-dress', 'utility-jumpsuit'],
  jackets: ['chore-jacket', 'lightweight-bomber', 'denim-trucker-jacket'],
  coats: ['hooded-raincoat', 'tailored-overcoat'],
}
