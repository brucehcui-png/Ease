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
    { src: crewneckSweater, width: 84, height: 92, look: 'cream cable-knit crewneck sweater' },
    { src: cardigan, width: 84, height: 92, look: 'heather grey button cardigan' },
    { src: turtleneck, width: 84, height: 94, look: 'mustard ribbed turtleneck sweater' },
  ],
  pants: [
    { src: chinos, width: 50, height: 104, look: 'khaki chinos' },
    { src: wideTrousers, width: 50, height: 104, look: 'charcoal wide-leg trousers' },
    { src: cargoPants, width: 50, height: 104, look: 'olive cargo pants' },
  ],
  jeans: [
    { src: blackJeans, width: 50, height: 104, look: 'black skinny jeans' },
    { src: lightJeans, width: 50, height: 104, look: 'light-wash ripped jeans' },
    { src: wideJeans, width: 50, height: 104, look: 'mid-wash wide-leg jeans' },
  ],
  shirts: [
    { src: stripedShirt, width: 84, height: 92, look: 'blue and white striped oxford shirt' },
    { src: flannelShirt, width: 84, height: 92, look: 'red plaid flannel shirt' },
    { src: tShirt, width: 84, height: 92, look: 'sage green t-shirt' },
  ],
  shorts: [
    { src: denimShorts, width: 56, height: 68, look: 'denim cut-off shorts' },
    { src: athleticShorts, width: 56, height: 68, look: 'navy athletic shorts with white side stripes' },
    { src: linenShorts, width: 56, height: 68, look: 'sage pleated linen shorts' },
  ],
  jackets: [
    { src: leatherJacket, width: 110, height: 98, look: 'black leather moto jacket' },
    { src: windbreaker, width: 110, height: 98, look: 'teal and cream color-block windbreaker' },
    { src: blazer, width: 110, height: 98, look: 'grey single-button blazer' },
  ],
}
