import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Sortable from 'sortablejs';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  FileImage,
  FlipHorizontal,
  FlipVertical,
  GripVertical,
  Loader2,
  Plus,
  RotateCcw,
  RotateCw,
  Settings2,
  Trash2,
  UploadCloud,
  X
} from 'lucide-react';
import { COMPRESSION_PRESETS, formatBytes, resolveCompressionSettings } from './lib/compression';
import { createImagePage, cloneImagePage, renderPageForPdf, revokePagePreview } from './lib/imageProcessing';
import { createImagePdf } from './lib/pdfExport';
import { normalizeRotation, transformStyle } from './lib/pageTransforms';
import { downloadBytes } from './lib/download';
import type { CompressionPresetId, ImagePage } from './lib/types';

const acceptedTypes = 'image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp,.heic,.heif,image/heic,image/heif';

export default function App() {
  const [pages, setPages] = useState<ImagePage[]>([]);
  const [preset, setPreset] = useState<CompressionPresetId>('balanced');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [advancedQuality, setAdvancedQuality] = useState(0.82);
  const [advancedDimension, setAdvancedDimension] = useState(2400);
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState('');
  const [messages, setMessages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const sortableRef = useRef<Sortable | null>(null);
  const pagesRef = useRef<ImagePage[]>([]);

  const settings = useMemo(
    () =>
      resolveCompressionSettings({
        preset,
        advanced: advancedOpen
          ? {
              quality: advancedQuality,
              maxDimension: advancedDimension
            }
          : undefined
      }),
    [advancedDimension, advancedOpen, advancedQuality, preset]
  );
  const totalSize = useMemo(() => pages.reduce((sum, page) => sum + page.originalSize, 0), [pages]);

  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  useEffect(
    () => () => {
      pagesRef.current.forEach(revokePagePreview);
    },
    []
  );

  useEffect(() => {
    if (!gridRef.current || pages.length < 2) {
      sortableRef.current?.destroy();
      sortableRef.current = null;
      return;
    }

    sortableRef.current?.destroy();
    sortableRef.current = Sortable.create(gridRef.current, {
      animation: 160,
      handle: '.page-card__handle',
      draggable: '.page-card',
      dataIdAttr: 'data-id',
      ghostClass: 'page-card--ghost',
      chosenClass: 'page-card--chosen',
      forceFallback: true,
      fallbackTolerance: 4,
      onEnd: () => {
        const order = sortableRef.current?.toArray() ?? [];
        setPages((current) => {
          const byId = new Map(current.map((page) => [page.id, page]));
          return order.map((id) => byId.get(id)).filter((page): page is ImagePage => Boolean(page));
        });
      }
    });

    return () => {
      sortableRef.current?.destroy();
      sortableRef.current = null;
    };
  }, [pages.length]);

  const importFiles = useCallback(async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);

    if (files.length === 0) return;

    setIsImporting(true);
    setMessages([]);

    const imported: ImagePage[] = [];
    const rejected: string[] = [];

    for (const file of files) {
      try {
        imported.push(await createImagePage(file));
      } catch (error) {
        rejected.push(error instanceof Error ? error.message : `${file.name} could not be imported.`);
      }
    }

    setPages((current) => [...current, ...imported]);
    setMessages(rejected);
    setIsImporting(false);
  }, []);

  const updatePage = useCallback((id: string, updater: (page: ImagePage) => ImagePage) => {
    setPages((current) => current.map((page) => (page.id === id ? updater(page) : page)));
  }, []);

  const movePage = useCallback((id: string, direction: -1 | 1) => {
    setPages((current) => {
      const index = current.findIndex((page) => page.id === id);
      const nextIndex = index + direction;

      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;

      const reordered = [...current];
      const [page] = reordered.splice(index, 1);
      reordered.splice(nextIndex, 0, page);
      return reordered;
    });
  }, []);

  const removePage = useCallback((id: string) => {
    setPages((current) => {
      const page = current.find((candidate) => candidate.id === id);
      if (page) revokePagePreview(page);
      return current.filter((candidate) => candidate.id !== id);
    });
  }, []);

  const duplicatePage = useCallback((page: ImagePage) => {
    setPages((current) => {
      const index = current.findIndex((candidate) => candidate.id === page.id);
      const duplicated = cloneImagePage(page);

      if (index === -1) return [...current, duplicated];

      const next = [...current];
      next.splice(index + 1, 0, duplicated);
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setPages((current) => {
      current.forEach(revokePagePreview);
      return [];
    });
    setMessages([]);
    setProgress('');
  }, []);

  const exportPdf = useCallback(async () => {
    if (pages.length === 0 || isExporting) return;

    setIsExporting(true);
    setMessages([]);
    setProgress('Preparing pages');

    try {
      const pdfPages = [];

      for (const [index, page] of pages.entries()) {
        setProgress(`Preparing ${index + 1} of ${pages.length}`);
        pdfPages.push(await renderPageForPdf(page, settings));
      }

      setProgress('Creating PDF');
      const pdfBytes = await createImagePdf(pdfPages, (completed, total) => {
        setProgress(`Writing ${completed} of ${total}`);
      });

      downloadBytes(pdfBytes, createPdfFileName(), 'application/pdf');
      setProgress(`PDF ready: ${formatBytes(pdfBytes.byteLength)}`);
    } catch (error) {
      setMessages([error instanceof Error ? error.message : 'The PDF could not be created.']);
      setProgress('');
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, pages, settings]);

  return (
    <main className="app-shell">
      <section className="topbar" aria-label="Workspace summary">
        <div>
          <p className="eyebrow">Private browser PDF maker</p>
          <h1>Image to PDF Studio</h1>
        </div>
        <div className="stats" aria-label="Current document">
          <span>{pages.length} pages</span>
          <span>{formatBytes(totalSize)}</span>
        </div>
      </section>

      <section className="workspace">
        <aside
          className={`drop-panel ${isDragging ? 'drop-panel--active' : ''}`}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            void importFiles(event.dataTransfer.files);
          }}
        >
          <label className="drop-target">
            <input
              ref={fileInputRef}
              aria-label="Add images"
              type="file"
              accept={acceptedTypes}
              multiple
              onChange={(event) => {
                if (event.target.files) {
                  void importFiles(event.target.files);
                  event.target.value = '';
                }
              }}
            />
            <UploadCloud aria-hidden="true" />
            <span>Add images</span>
          </label>

          <div className="settings-panel" aria-label="PDF size">
            <div className="panel-heading">
              <h2>Size</h2>
              <button
                type="button"
                className="icon-button"
                aria-label={advancedOpen ? 'Hide advanced settings' : 'Show advanced settings'}
                onClick={() => setAdvancedOpen((current) => !current)}
              >
                <Settings2 aria-hidden="true" />
              </button>
            </div>

            <div className="segmented" aria-label="Compression preset">
              {COMPRESSION_PRESETS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={preset === item.id}
                  onClick={() => setPreset(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {advancedOpen ? (
              <div className="advanced-settings">
                <label>
                  <span>Quality {Math.round(advancedQuality * 100)}%</span>
                  <input
                    type="range"
                    min="25"
                    max="100"
                    value={Math.round(advancedQuality * 100)}
                    onChange={(event) => setAdvancedQuality(Number(event.target.value) / 100)}
                  />
                </label>
                <label>
                  <span>Max side {advancedDimension}px</span>
                  <input
                    type="range"
                    min="800"
                    max="4200"
                    step="100"
                    value={advancedDimension}
                    onChange={(event) => setAdvancedDimension(Number(event.target.value))}
                  />
                </label>
              </div>
            ) : null}
          </div>

          <div className="action-stack">
            <button
              type="button"
              className="primary-button"
              disabled={pages.length === 0 || isExporting || isImporting}
              onClick={() => void exportPdf()}
            >
              {isExporting ? <Loader2 className="spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
              Create PDF
            </button>
            <button type="button" className="secondary-button" disabled={pages.length === 0} onClick={clearAll}>
              <X aria-hidden="true" />
              Clear
            </button>
          </div>

          {isImporting ? <p className="status-line">Importing images</p> : null}
          {progress ? <p className="status-line">{progress}</p> : null}
          {messages.length > 0 ? (
            <div className="message-list" role="alert">
              {messages.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          ) : null}
        </aside>

        <section className="pages-area" aria-label="Pages">
          {pages.length === 0 ? (
            <div className="empty-state">
              <FileImage aria-hidden="true" />
              <p>No pages yet</p>
              <button type="button" onClick={() => fileInputRef.current?.click()}>
                <Plus aria-hidden="true" />
                Add images
              </button>
            </div>
          ) : (
            <div ref={gridRef} className="page-grid">
              {pages.map((page, index) => (
                <article className="page-card" key={page.id} data-id={page.id}>
                  <div className="page-card__top">
                    <button type="button" className="page-card__handle" aria-label={`Reorder ${page.name}`}>
                      <GripVertical aria-hidden="true" />
                    </button>
                    <span>{index + 1}</span>
                    <button type="button" className="icon-button" aria-label={`Remove ${page.name}`} onClick={() => removePage(page.id)}>
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>

                  <div className="page-preview">
                    <img src={page.previewUrl} alt="" style={{ transform: transformStyle(page) }} />
                  </div>

                  <div className="page-meta">
                    <strong title={page.name}>{page.name}</strong>
                    <span>
                      {page.width} x {page.height} | {formatBytes(page.originalSize)}
                    </span>
                  </div>

                  <div className="page-actions" aria-label={`Tools for page ${index + 1}`}>
                    <button type="button" aria-label="Move page up" disabled={index === 0} onClick={() => movePage(page.id, -1)}>
                      <ArrowUp aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move page down"
                      disabled={index === pages.length - 1}
                      onClick={() => movePage(page.id, 1)}
                    >
                      <ArrowDown aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Rotate page left"
                      onClick={() =>
                        updatePage(page.id, (current) => ({
                          ...current,
                          rotation: normalizeRotation(current.rotation - 90)
                        }))
                      }
                    >
                      <RotateCcw aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Rotate page right"
                      onClick={() =>
                        updatePage(page.id, (current) => ({
                          ...current,
                          rotation: normalizeRotation(current.rotation + 90)
                        }))
                      }
                    >
                      <RotateCw aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Flip page horizontally"
                      onClick={() => updatePage(page.id, (current) => ({ ...current, flipX: !current.flipX }))}
                    >
                      <FlipHorizontal aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Flip page vertically"
                      onClick={() => updatePage(page.id, (current) => ({ ...current, flipY: !current.flipY }))}
                    >
                      <FlipVertical aria-hidden="true" />
                    </button>
                    <button type="button" aria-label="Duplicate page" onClick={() => duplicatePage(page)}>
                      <Copy aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function createPdfFileName() {
  const now = new Date();
  const stamp = now.toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `images-${stamp}.pdf`;
}
