'use client';

import { useState } from 'react';
import { Image } from '@/types/backend-api';
import { ImageIcon } from 'lucide-react';

interface PreviewImageContentBlockProps {
  content: Image;
  onComplete: (contentId: number) => Promise<void>;
  isInteractive?: boolean;
}

export default function PreviewImageContentBlock({
  content,
  onComplete,
  isInteractive = true,
}: PreviewImageContentBlockProps) {
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  const handleComplete = async () => {
    if (!isInteractive || content.isComplete) return;
    try {
      setCompleting(true);
      setError(null);
      await onComplete(content.id);
    } catch (err) {
      console.error('Error marking image complete:', err);
      setError(err instanceof Error ? err.message : 'Failed to mark as complete');
    } finally {
      setCompleting(false);
    }
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const handleImageLoad = () => {
    setImageError(false);
  };

  return (
    <div className="min-h-full" style={{ backgroundColor: 'var(--content-bg)' }}>
      {/* Main Content Area */}
      <div className="max-w-4xl mx-auto px-8 py-8">
        {/* Content Title */}
        <h1 className="text-3xl font-bold mb-8" style={{ color: 'var(--content-heading)' }}>
          {content.title}
        </h1>

        {/* Image Section */}
        <div className="mb-8">
          {content.imageUrl ? (
            <div className="relative bg-gray-50 rounded-lg overflow-hidden shadow-lg">
              {!imageError ? (
                <img
                  src={content.imageUrl}
                  alt={content.title}
                  onError={handleImageError}
                  onLoad={handleImageLoad}
                  className="w-full h-auto rounded-lg"
                  style={{ maxHeight: '600px', objectFit: 'contain', backgroundColor: 'white' }}
                />
              ) : (
                <div
                  className="w-full h-96 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: 'var(--muted)' }}
                >
                  <div className="text-center">
                    <ImageIcon className="h-16 w-16 mx-auto mb-4" style={{ color: 'var(--content-muted)' }} />
                    <p style={{ color: 'var(--content-muted)' }} className="text-lg font-medium">Failed to load image</p>
                    <p style={{ color: 'var(--content-muted)' }} className="text-sm mt-2 break-all max-w-md">
                      {content.imageUrl}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div
              className="w-full h-96 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--muted)' }}
            >
              <div className="text-center">
                <ImageIcon className="h-16 w-16 mx-auto mb-4" style={{ color: 'var(--content-muted)' }} />
                <p style={{ color: 'var(--content-muted)' }} className="text-lg">No image available</p>
              </div>
            </div>
          )}
        </div>

        {/* Description/Caption */}
        {content.body && (
          <div className="prose prose-lg max-w-none">
            <h3 className="text-xl font-bold mb-4" style={{ color: 'var(--content-heading)' }}>
              Description
            </h3>
            {content.body.split('\n').map((line, idx) => {
              // Handle different content formatting
              if (line.trim() === '') {
                return <div key={idx} className="mb-4" />;
              }

              // Check if it's a heading (starts with numbers like "1.", "2.", etc.)
              if (/^\d+\.\s/.test(line.trim())) {
                return (
                  <h4 key={idx} className="text-lg font-semibold mt-6 mb-3" style={{ color: 'var(--content-heading)' }}>
                    {line.trim()}
                  </h4>
                );
              }

              // Check if it's a subheading or key point
              if (line.includes(':') && line.length < 100) {
                return (
                  <h5 key={idx} className="text-base font-semibold mt-4 mb-2" style={{ color: 'var(--content-heading)' }}>
                    {line.trim()}
                  </h5>
                );
              }

              // Regular paragraph
              return (
                <p key={idx} className="mb-4 text-base leading-relaxed" style={{ color: 'var(--content-foreground)' }}>
                  {line.trim()}
                </p>
              );
            })}
          </div>
        )}

        {error && (
          <div
            className="mt-6 p-4 rounded-lg border"
            style={{
              backgroundColor: 'var(--content-error-bg)',
              borderColor: 'var(--content-error-border)'
            }}
          >
            <p className="text-sm" style={{ color: 'var(--content-error-text)' }}>{error}</p>
          </div>
        )}

        {/* Mark Complete Button - Only show if not completed */}
        {isInteractive && !content.isComplete && (
          <div className="mt-12 pt-6" style={{ borderTop: `1px solid var(--content-border)` }}>
            <button
              onClick={handleComplete}
              disabled={completing}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-medium text-sm transition-colors duration-200 disabled:opacity-50 hover:opacity-90"
              style={{
                backgroundColor: completing ? 'var(--muted)' : 'var(--primary)',
                color: 'var(--primary-foreground)'
              }}
            >
              {completing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
                  Marking Complete...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Mark as Complete
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}