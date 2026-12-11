// Shapes for POST /api/outfit, shared by the app and the function (api/outfit.ts).

/** One piece as the app describes it. */
export interface OutfitPieceInput {
  id: string
  /** The category's id ("dresses"), which stays the same when the user renames the category. */
  categoryId?: string
  category: string
  name: string
  /** What the placeholder drawing shows, e.g. "camel double-breasted peacoat". */
  look?: string
  material?: string
  care?: string
  /** A small JPEG of the user's photo, base64 without the data: prefix. */
  photo?: string
}

export interface OutfitRequest {
  weather: {
    feelsLikeF: number
    temperatureF: number
    highF: number
    lowF: number
    description: string
    windSpeed: number
    precipitationChance: number
    isNight: boolean
    /** e.g. "3 PM 52°F rain 60%" for the next few hours */
    later: string[]
  }
  pieces: OutfitPieceInput[]
  /** Yesterday's (or the last) outfit, to avoid repeating it. */
  previous?: string[]
}

export interface OutfitResponse {
  pieceIds: string[]
  /** One short sentence on why these work together today. */
  note: string
}
