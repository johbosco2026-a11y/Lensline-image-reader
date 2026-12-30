# Lensline Image Reader

Lensline is a browser-based, text-first image indexing workspace built from the requirements in `imagereader.txt`. It runs OCR locally with Tesseract.js, conditionally routes low-text or low-confidence results to a visual fallback state, and exports normalized JSON or CSV.

## Run and package

```bash
pnpm install
pnpm build
```

The production web bundle is written to `dist/`. This is a Vite web application, not a native Windows binary. To ship an `.exe`, wrap the generated UI with Tauri or Electron and move the OCR worker into the host process.

## Implemented pipeline

1. **Ingestion:** multi-file picker, drag/drop, image validation, browser previews, dimensions, batch queue.
2. **Text-first extraction:** English OCR through Tesseract.js with live per-image progress and confidence.
3. **Conditional routing:** configurable minimum word count and confidence threshold. Sparse or uncertain images become `words_and_object` or `visual_fallback` records.
4. **Semantic synthesis:** lightweight deterministic category hints and plain-English summaries.
5. **Index and export:** full-text search across filename, OCR, summary, category and tags; category filtering; JSON and CSV exports.

## Production extension points

- Replace `scanFile()` in `src/App.tsx` with a worker API when processing large batches.
- Add DBNet/CRAFT and layout coordinates before Tesseract when document structure matters.
- Send only escalated records to a VLM such as Qwen-VL or Llama Vision.
- Persist records in PostgreSQL with full-text search and pgvector.
- Add perceptual hashes at ingestion to reject near-duplicates.
- Move Tesseract into a Web Worker to keep interaction fluid on very large images.

## Output schema

JSON exports match the brief: `file_name`, `scan_mode`, `category`, `what_it_is_about`, `extracted_text_summary`, `visual_tags`, and `confidence`.
