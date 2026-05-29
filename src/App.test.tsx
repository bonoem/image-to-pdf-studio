import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { revokePagePreview } from './lib/imageProcessing';

vi.mock('./lib/imageProcessing', () => ({
  createImagePage: vi.fn(async (file: File) => ({
    id: 'page-1',
    name: file.name,
    file,
    previewUrl: 'blob:page-1',
    width: 100,
    height: 80,
    originalSize: file.size,
    workingSize: file.size,
    mimeType: file.type,
    rotation: 0,
    flipX: false,
    flipY: false
  })),
  cloneImagePage: vi.fn((page) => ({ ...page, id: `${page.id}-copy`, previewUrl: 'blob:copy' })),
  renderPageForPdf: vi.fn(),
  revokePagePreview: vi.fn()
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('App shell', () => {
  it('starts with a focused upload workflow and disabled export', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /image to pdf studio/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/add images/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create pdf/i })).toBeDisabled();
  });

  it('switches compression presets through the visible controls', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /small/i }));

    expect(screen.getByRole('button', { name: /small/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps active previews alive when editing a page', async () => {
    render(<App />);

    const file = new File(['image'], 'receipt.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText(/add images/i), {
      target: { files: [file] }
    });
    await screen.findByText('receipt.jpg');

    fireEvent.click(screen.getByRole('button', { name: /rotate page right/i }));

    await waitFor(() => {
      expect(revokePagePreview).not.toHaveBeenCalled();
    });
  });
});
