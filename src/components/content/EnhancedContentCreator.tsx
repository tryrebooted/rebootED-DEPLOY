'use client';

import { useState } from 'react';
import { ContentType } from '@/utils/api/backend-client';
import dynamic from 'next/dynamic';
import { NewContentRequest, ContentResponse } from '@/types/backend-api';
import { apiService } from '@/services/api';
// import { saveImageContent } from '@/utils/imageContentStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { FileText, HelpCircle, Video, ImageIcon } from 'lucide-react';

// Dynamically import the markdown editor to avoid SSR issues
const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

interface EnhancedContentCreatorProps {
  moduleId: number;
  onContentCreated: (newContent: ContentResponse) => void;
  onCancel: () => void;
}


export default function EnhancedContentCreator({
  moduleId,
  onContentCreated,
  onCancel
}: EnhancedContentCreatorProps) {
  // Basic content fields
  const [contentType, setContentType] = useState<ContentType>(ContentType.Text);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  // Question-specific fields
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [matches, setMatches] = useState<[string, string][]>([['', ''], ['', '']]);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');


  const [correctAnswer, setCorrectAnswer] = useState('');

  // UI state
  const [currentStep, setCurrentStep] = useState<'type' | 'content'>('type');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getContentTypeDisplayName = (type: ContentType): string => {
    switch (type) {
      case ContentType.Text: return 'Text';
      case ContentType.MultipleChoiceQuestion: return 'Multiple Choice Question';
      case ContentType.MatchingQuestion: return 'Matching Question';
      case ContentType.Video: return 'Video';
      case ContentType.Image: return 'Image';
    }
  }

  const getContentTypeIcon = (type: ContentType) => {
    switch (type) {
      case ContentType.Text: return <FileText className="h-5 w-5" />;
      case ContentType.MultipleChoiceQuestion: return <HelpCircle className="h-5 w-5" />;
      case ContentType.MatchingQuestion: return <HelpCircle className="h-5 w-5" />;
      case ContentType.Video: return <Video className="h-5 w-5" />;
      case ContentType.Image: return <ImageIcon className="h-5 w-5" />;
    }
  };

  const getContentTypeDescription = (type: ContentType) => {
    switch (type) {
      case ContentType.Text: return 'Rich text content with formatting, images, and links';
      case ContentType.MultipleChoiceQuestion: return 'Multiple choice questions with automatic grading';
      case ContentType.MatchingQuestion: return 'A Question where you have to map between answers on two different sides';
      case ContentType.Video: return 'Video content with embedded players';
      case ContentType.Image: return 'Display images with captions and descriptions';
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const addOption = () => {
    setOptions([...options, '']);
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      const newOptions = options.filter((_, i) => i !== index);
      setOptions(newOptions);
      if (correctAnswer === options[index]) {
        setCorrectAnswer('');
      }
    }
  };


  /**
   * Update one side (0 = left, 1 = right) of a given match pair.
   */
  const handleMatchChange = (
    index: number,
    side: 0 | 1,
    value: string
  ) => {
    setMatches(prev =>
      prev.map((pair, i) =>
        i === index
          ? (side === 0
            ? [value, pair[1]]
            : [pair[0], value]
          ) as [string, string]
          : pair
      )
    );
  };

  /**
   * Append a new (empty) pair to the matches array.
   */
  const addMatch = () => {
    setMatches(prev => [...prev, ['', '']]);
  };

  /**
   * Remove the match pair at the given index (requires at least 2 pairs).
   */
  const removeMatch = (index: number) => {
    setMatches(prev =>
      prev.length > 2 ? prev.filter((_, i) => i !== index) : prev
    );
  };


  const validateContent = (): string | null => {
    if (!title.trim()) return 'Title is required';
    // Body is optional, so we don't validate it as required

    if (contentType === ContentType.MultipleChoiceQuestion) {
      const nonEmptyOptions = options.filter(opt => opt.trim());
      if (nonEmptyOptions.length < 2) return 'Questions must have at least 2 options';
      if (!correctAnswer.trim()) return 'Correct answer is required for questions';
      if (!options.includes(correctAnswer)) return 'Correct answer must be one of the provided options';
    }
    if (contentType === ContentType.MatchingQuestion) {
      if (matches.length < 2) return 'Matching questions must have at least 2 pairs';
      if (matches.some(pair => !pair[0].trim() || !pair[1].trim())) {
        return 'All match pairs must have both left and right items filled';
      }
    }
    if (contentType === ContentType.Video) {
      if (!videoUrl.trim()) return 'Video URL is required';
    }
    if (contentType === ContentType.Image) {
      if (!imageUrl.trim()) return 'Image URL is required';
    }
    return null;
  };

  const handleSubmit = async () => {
    const validationError = validateContent();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setCreating(true);
      setError(null);

      const contentData: NewContentRequest = {
        type: contentType,
        title: title.trim(),
        body: body.trim() || null,
        moduleId,
        ...(contentType === ContentType.MultipleChoiceQuestion && {
          options: options.filter(opt => opt.trim()),
          correctAnswer: correctAnswer.trim()
        }),
        ...(contentType === ContentType.MatchingQuestion && {
          matches: matches
            .filter(([left, right]) => left.trim() && right.trim())
            .map(([left, right]) => ({
              first: left.trim(),
              second: right.trim()
            }))
        }),
        ...(contentType === ContentType.Video && {
          videoUrl: videoUrl.trim()
        }),
        ...(contentType === ContentType.Image && {
          imageUrl: imageUrl.trim()
        })
      };

      // let createdContent;
      
      // For Image content, store in localStorage for now (not connecting to backend)
      // if (contentType === ContentType.Image) {
      //   createdContent = saveImageContent(moduleId, {
      //     title: title.trim(),
      //     body: body.trim() || null,
      //     type: 'Image' as const,
      //     moduleId,
      //     position: 0,
      //     isComplete: false,
      //     imageUrl: imageUrl.trim()
      //   });
      // } else {
      //   // For other content types, use the API as usual
      //   createdContent = await apiService.createContent(contentData);
      // }
      // createdContent = await apiService.createContent(contentData);
      const createdContent = await apiService.createContent(contentData);

      // Reset form
      setTitle('');
      setBody('');
      setOptions(['', '', '', '']);
      setCorrectAnswer('');
      setVideoUrl('');
      setImageUrl('');
      setContentType(ContentType.Text);
      setCurrentStep('type');

      console.log('✅ Content created successfully, calling onContentCreated callback');
      onContentCreated(createdContent);
    } catch (err) {
      console.error('Error creating content:', err);
      setError(err instanceof Error ? err.message : 'Failed to create content');
    } finally {
      setCreating(false);
    }
  };



  const renderTypeSelection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">Choose Content Type</h3>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 px-2">
        {([ContentType.Text, ContentType.MultipleChoiceQuestion, ContentType.MatchingQuestion, ContentType.Video, ContentType.Image] as ContentType[]).map((type) => (
          <Card
            key={type}
            className={`cursor-pointer transition-all hover:shadow-md ${contentType === type ? 'ring-2 ring-blue-500 bg-blue-50' : ''
              }`}
            onClick={() => setContentType(type)}
          >
            <CardContent className="p-4 text-center">
              <div className="flex justify-center mb-2">
                {getContentTypeIcon(type)}
              </div>
              <h4 className="font-medium mb-1 text-sm">{getContentTypeDisplayName(type)}</h4>
              <p className="text-xs text-gray-600">{getContentTypeDescription(type)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="flex justify-end mt-4">
        <Button onClick={() => setCurrentStep('content')}>
          Next: Create Content
        </Button>
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      {currentStep === 'type' && renderTypeSelection()}

      {currentStep === 'content' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`Enter ${contentType.toLowerCase()} title...`}
                  className="mt-1"
                />
              </div>

              {contentType === ContentType.Video && (
                <div>
                  <Label htmlFor="videoUrl">Video URL</Label>
                  <Input
                    id="videoUrl"
                    value={videoUrl}
                    onChange={e => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/embed/VIDEO_ID"
                    className="mt-1"
                  />
                </div>
              )}

              {contentType === ContentType.Image && (
                <div>
                  <Label htmlFor="imageUrl">Image URL</Label>
                  <Input
                    id="imageUrl"
                    value={imageUrl}
                    onChange={e => setImageUrl(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="mt-1"
                  />
                  {/* Image Preview */}
                  {imageUrl && (
                    <div className="mt-3">
                      <Label>Preview:</Label>
                      <div className="mt-1 border rounded-lg overflow-hidden">
                        <img
                          src={imageUrl}
                          alt="Preview"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const errorDiv = e.currentTarget.nextElementSibling as HTMLElement;
                            if (errorDiv) errorDiv.style.display = 'block';
                          }}
                          className="w-full h-auto max-h-48 object-contain"
                        />
                        <div className="hidden p-4 text-center text-gray-500 bg-gray-50">
                          Failed to load image. Please check the URL.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="body">
                {contentType === ContentType.MultipleChoiceQuestion || contentType === ContentType.MatchingQuestion 
                  ? 'Question Text' 
                  : contentType === ContentType.Image 
                    ? 'Image Description/Caption' 
                    : 'Content'}
              </Label>
              <div className="mt-1" data-color-mode="light">
                <MDEditor
                  value={body}
                  onChange={(val) => setBody(val || '')}
                  preview="edit"
                  height={120}
                />
              </div>
            </div>

            {contentType === ContentType.MultipleChoiceQuestion && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <Label>Answer Options</Label>
                  {options.map((option, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Input
                        value={option}
                        onChange={(e) => handleOptionChange(index, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeOption(index)}
                        disabled={options.length <= 2}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                  <Button type="button" variant="outline" onClick={addOption} size="sm">
                    Add Option
                  </Button>
                </div>

                <div>
                  <Label htmlFor="correctAnswer">Correct Answer</Label>
                  <Select value={correctAnswer} onValueChange={setCorrectAnswer}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select correct answer" />
                    </SelectTrigger>
                    <SelectContent>
                      {options.filter(opt => opt.trim()).map((option, index) => (
                        <SelectItem key={index} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}


            {contentType === ContentType.MatchingQuestion && (
              <div className="space-y-2">
                <div className="font-medium">Match Pairs:</div>

                {matches.map((pair, i) => (
                  <div key={i} className="flex items-center gap-2">
                    {/* Left side: A., B., C… */}
                    <span>{String.fromCharCode(65 + i)}.</span>
                    <input
                      placeholder={`Left ${String.fromCharCode(65 + i)}`}
                      value={pair[0]}
                      onChange={e => handleMatchChange(i, 0, e.target.value)}
                      className="flex-1 border p-1 rounded"
                    />

                    <span className="px-1 font-bold">→</span>

                    {/* Right side: 1., 2., 3… */}
                    <span>{i + 1}.</span>
                    <input
                      placeholder={`Right ${i + 1}`}
                      value={pair[1]}
                      onChange={e => handleMatchChange(i, 1, e.target.value)}
                      className="flex-1 border p-1 rounded"
                    />

                    {matches.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeMatch(i)}
                        className="btn-danger text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addMatch}
                  className="btn-primary text-sm"
                >
                  Add Pair
                </button>
              </div>
            )}
            {/* Video preview */}
            {contentType === ContentType.Video && videoUrl.trim() && (
              <div className="space-y-2">
                <Label>Video Preview</Label>
                <div className="aspect-video rounded overflow-hidden border max-w-md">
                  <iframe
                    src={videoUrl}
                    title="Video Preview"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              </div>
            )}


            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep('type')}>
                Back
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={onCancel} disabled={creating}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit} disabled={creating}>
                  {creating ? 'Creating...' : 'Create Content'}
                </Button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
