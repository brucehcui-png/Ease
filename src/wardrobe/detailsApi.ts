// Shapes for POST /api/details, shared by the app and the function (api/details.ts).

export interface DetailsRequest {
  /** The care label, as a JPEG in base64 without the data: prefix. */
  label: string
  /** The piece itself (optional), to help when the label is hard to read. */
  piece?: string
}

export interface DetailsResponse {
  /** e.g. "60% cotton, 40% polyester"; empty when the label doesn't say. */
  material: string
  /** e.g. "Machine wash cold, tumble dry low"; empty when the label doesn't say. */
  care: string
}
