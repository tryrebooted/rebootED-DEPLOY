'use client';

import { useState } from 'react';
import { Image } from '@/types/backend-api';
import { Button } from '@/components/ui/button';
import { Edit } from 'lucide-react';

interface ImageContentBlockProps {
    content: Image;
    onComplete: (contentId: number) => Promise<void>;
    onEdit?: (contentId: number) => void;
    isInteractive?: boolean;
}

export default function ImageContentBlock({
    content,
    onComplete,
    onEdit,
    isInteractive = true,
}: ImageContentBlockProps) {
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
        <div
            className="mb-4 p-5 rounded-lg border relative"
            style={{
                backgroundColor: content.isComplete ? 'var(--secondary)' : 'var(--card)',
                borderColor: 'var(--border)',
                borderLeft: `4px solid ${content.isComplete ? 'var(--secondary)' : 'var(--primary)'}`,
            }}
        >
            <div className="flex justify-between items-start mb-3">
                <h4
                    className="m-0 text-lg font-semibold"
                    style={{ color: content.isComplete ? 'var(--secondary-foreground)' : 'var(--card-foreground)' }}
                >
                    {content.title}
                </h4>
                <div className="flex items-center gap-2">
                    {content.isComplete && (
                        <span className="text-sm font-medium" style={{ color: 'var(--secondary-foreground)' }}>
                            ✓ Complete
                        </span>
                    )}
                    <span
                        className="px-2 py-1 rounded text-xs font-medium"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)' }}
                    >
                        Image
                    </span>
                    {isInteractive && onEdit && (
                        <Button
                            onClick={() => onEdit(content.id)}
                            variant="outline"
                            size="sm"
                            className="border-[var(--border)] text-[var(--primary)]"
                        >
                            <Edit className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            {/* Image display */}
            <div className="mb-4">
                {content.imageUrl ? (
                    <div className="relative">
                        {!imageError ? (
                            <img
                                src={content.imageUrl}
                                alt={content.title}
                                onError={handleImageError}
                                onLoad={handleImageLoad}
                                className="w-full h-auto rounded-lg shadow-sm border border-[var(--border)]"
                                style={{ maxHeight: '400px', objectFit: 'contain' }}
                            />
                        ) : (
                            <div 
                                className="w-full h-64 rounded-lg border-2 border-dashed flex items-center justify-center"
                                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--muted)' }}
                            >
                                <div className="text-center">
                                    <div className="text-4xl mb-2">🖼️</div>
                                    <p className="text-[var(--muted-foreground)] text-sm">
                                        Failed to load image
                                    </p>
                                    <p className="text-[var(--muted-foreground)] text-xs mt-1">
                                        {content.imageUrl}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div 
                        className="w-full h-64 rounded-lg border-2 border-dashed flex items-center justify-center"
                        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--muted)' }}
                    >
                        <div className="text-center">
                            <div className="text-4xl mb-2">🖼️</div>
                            <p className="text-[var(--muted-foreground)]">No image URL provided</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Description/Caption body */}
            {content.body && (
                <div className="mb-4 text-[var(--muted-foreground)] leading-relaxed">
                    <div className="text-sm font-medium mb-2 text-[var(--card-foreground)]">Description:</div>
                    {content.body.split('\n').map((line, idx) => (
                        <p key={idx} className="mb-2 last:mb-0">
                            {line}
                        </p>
                    ))}
                </div>
            )}

            {error && (
                <div className="mb-3 p-2 rounded border text-sm" style={{ backgroundColor: 'var(--destructive)', color: 'var(--destructive-foreground)', borderColor: 'var(--destructive)' }}>
                    {error}
                </div>
            )}

            {/* Mark complete button is commented out for now 
            {isInteractive && !content.isComplete && (
                <button
                    onClick={handleComplete}
                    disabled={completing}
                    className={`px-4 py-2 rounded font-medium text-sm transition-colors ${completing ? 'bg-[var(--muted-foreground)] cursor-not-allowed' : 'bg-[var(--secondary)] hover:bg-[var(--accent)] cursor-pointer'
                        } text-[var(--secondary-foreground)]`}
                >
                    {completing ? 'Marking Complete...' : 'Mark as Complete'}
                </button>
            )} */}
        </div>
    );
}