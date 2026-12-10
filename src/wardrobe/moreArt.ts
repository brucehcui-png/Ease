import type { Illustration } from './categories'
import crewneckSweater from '../assets/illustrations/crewneck-sweater.svg'
import cardigan from '../assets/illustrations/cardigan.svg'
import turtleneck from '../assets/illustrations/turtleneck.svg'
import chinos from '../assets/illustrations/chinos.svg'
import wideTrousers from '../assets/illustrations/wide-trousers.svg'
import cargoPants from '../assets/illustrations/cargo-pants.svg'
import blackJeans from '../assets/illustrations/black-jeans.svg'
import lightJeans from '../assets/illustrations/light-jeans.svg'
import wideJeans from '../assets/illustrations/wide-jeans.svg'
import stripedShirt from '../assets/illustrations/striped-shirt.svg'
import flannelShirt from '../assets/illustrations/flannel-shirt.svg'
import tShirt from '../assets/illustrations/t-shirt.svg'
import denimShorts from '../assets/illustrations/denim-shorts.svg'
import athleticShorts from '../assets/illustrations/athletic-shorts.svg'
import linenShorts from '../assets/illustrations/linen-shorts.svg'
import leatherJacket from '../assets/illustrations/leather-jacket.svg'
import windbreaker from '../assets/illustrations/windbreaker.svg'
import blazer from '../assets/illustrations/blazer.svg'

/**
 * Extra placeholder drawings per category, after the category's own drawing,
 * so a category's new pieces don't all look the same (see artFor in pieces.ts).
 * Drawn in the style of the Figma illustrations.
 */
export const MORE_ART: Record<string, Illustration[]> = {
  sweaters: [
    { src: crewneckSweater, width: 84, height: 92 },
    { src: cardigan, width: 84, height: 92 },
    { src: turtleneck, width: 84, height: 94 },
  ],
  pants: [
    { src: chinos, width: 50, height: 104 },
    { src: wideTrousers, width: 50, height: 104 },
    { src: cargoPants, width: 50, height: 104 },
  ],
  jeans: [
    { src: blackJeans, width: 50, height: 104 },
    { src: lightJeans, width: 50, height: 104 },
    { src: wideJeans, width: 50, height: 104 },
  ],
  shirts: [
    { src: stripedShirt, width: 84, height: 92 },
    { src: flannelShirt, width: 84, height: 92 },
    { src: tShirt, width: 84, height: 92 },
  ],
  shorts: [
    { src: denimShorts, width: 56, height: 68 },
    { src: athleticShorts, width: 56, height: 68 },
    { src: linenShorts, width: 56, height: 68 },
  ],
  jackets: [
    { src: leatherJacket, width: 110, height: 98 },
    { src: windbreaker, width: 110, height: 98 },
    { src: blazer, width: 110, height: 98 },
  ],
}
