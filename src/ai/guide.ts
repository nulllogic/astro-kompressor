/**
 * How an AI assistant should present the report. The same text goes into the
 * report itself (for tools that only get the JSON, such as a file uploaded to
 * ChatGPT) and into the block in AGENTS.md (for coding agents).
 */
export const PRESENTATION_GUIDE: string[] = [
  "Use this when the user asks what astro-kompressor optimized, or right after you ran a build for them.",
  "Lead with one headline: the SVG size before and after, and the percentage saved. Put image savings next to it if `images` is not null.",
  "Then show the files with the largest `savedBytes` (up to 8), each with its before and after size and a bar for `savedPercent`. Sum up the rest in one line.",
  "If you can draw visuals in the conversation (an inline widget, an artifact, a canvas or a chart), draw one compact card: the headline number large, before and after bars on a shared scale, then the file list. Keep it readable in light and dark themes.",
  "If you can only write text, use a Markdown table with a 10-character bar per file, where each block is 10%: `██░░░░░░░░` for 20.5%.",
  "Show sizes in KB or MB (1 KB = 1024 bytes) with one decimal, not in raw bytes.",
  "Take every number from the report and don't estimate page speed, bandwidth or cost from it. Files with `savedBytes: 0` were already as small as SVGO could make them.",
  "`images.savedPercent` compares each variant with its own original. Don't add image and SVG savings into one total.",
  "Mention `svg.skipped` files if there are any: SVGO could not parse them.",
  "If `generatedAt` is older than the user's latest changes, say so and offer to run the build again.",
];
