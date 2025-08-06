'use client'

import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  BookOpen,
  FileText,
  User,
  CheckCircle,
  Play,
  HelpCircle,
  ImageIcon
} from "lucide-react";
import { Course, Module, ContentResponse, isMultipleChoiceQuestionContent, isMatchingQuestionContent, isVideoContent, isImageContent } from "@/types/backend-api";
import { apiService } from '@/services/api';
import TextContentBlock from './TextContentBlock';
import MultipleChoiceQuestionContentBlock from './MultipleChoiceQuestionContentBlock';
import MatchingQuestionContentBlock from './MatchingQuestionContentBlock';
import VideoContentBlock from './VideoContentBlock';
import ImageContentBlock from './ImageContentBlock';
// Preview content blocks for professional LMS experience
import PreviewTextContentBlock from './preview/PreviewTextContentBlock';
import PreviewMultipleChoiceQuestionContentBlock from './preview/PreviewMultipleChoiceQuestionContentBlock';
import PreviewMatchingQuestionContentBlock from './preview/PreviewMatchingQuestionContentBlock';
import PreviewVideoContentBlock from './preview/PreviewVideoContentBlock';
import PreviewImageContentBlock from './preview/PreviewImageContentBlock';

interface CourseViewProps {
  course: Course;
  modules: Module[];
  isLoading?: boolean;
  error?: string | null;
  showBackButton?: boolean;
  onBackClick?: () => void;
  showStudentView?: boolean;
  onContentUpdate?: () => void;
  usePreviewBlocks?: boolean; // New prop to control which content blocks to use
  isPreviewMode?: boolean; // New prop to control interactivity - when true, disables all interactions
  viewerRole?: 'Teacher' | 'Student'; // New prop to control whether to show Teacher or Student
}

const CourseView: React.FC<CourseViewProps> = ({
  course,
  modules,
  showBackButton = true,
  onBackClick,
  showStudentView = true,
  onContentUpdate,
  usePreviewBlocks = false,
  isPreviewMode = false,
  viewerRole = 'Student'
}) => {
  // State for sidebar and content
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [moduleContents, setModuleContents] = useState<{ [key: number]: ContentResponse[] }>({});
  const [loadingContent, setLoadingContent] = useState<{ [key: number]: boolean }>({});

  // Load content for a module
  const loadModuleContent = useCallback(async (moduleId: number) => {
    if (moduleContents[moduleId] || loadingContent[moduleId]) return;

    try {
      setLoadingContent(prev => ({ ...prev, [moduleId]: true }));
      const content = await apiService.getContentByModuleId(moduleId);
      setModuleContents(prev => ({ ...prev, [moduleId]: content }));
    } catch (error) {
      console.error('Error loading module content:', error);
    } finally {
      setLoadingContent(prev => ({ ...prev, [moduleId]: false }));
    }
  }, [moduleContents, loadingContent]);

  // Load content count for all modules on initial load and set first module as selected
  useEffect(() => {
    if (modules.length > 0) {
      // Set first module as selected by default
      if (!selectedModule) {
        setSelectedModule(modules[0]);
      }
      
      modules.forEach(module => {
        if (!moduleContents[module.id] && !loadingContent[module.id]) {
          loadModuleContent(module.id);
        }
      });
    }
  }, [modules, loadModuleContent, selectedModule]);



  // Handle module selection
  const handleModuleSelect = (module: Module) => {
    setSelectedModule(module);
  };

  // Handle content selection (for scrolling to specific content)
  const handleContentSelect = (content: ContentResponse) => {
    // Scroll to the content section
    const contentElement = document.getElementById(`content-${content.id}`);
    if (contentElement) {
      contentElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Handle content completion/update
  const handleContentComplete = async (contentId: number) => {
    try {
      const updatedContent = await apiService.markContentComplete(contentId);

      // Update the content in moduleContents
      setModuleContents(prev => {
        const newContents = { ...prev };
        Object.keys(newContents).forEach(moduleId => {
          newContents[parseInt(moduleId)] = newContents[parseInt(moduleId)].map(item =>
            item.id === contentId ? updatedContent : item
          );
        });
        return newContents;
      });

      // No need to update selected content as we're showing all content

      if (onContentUpdate) {
        onContentUpdate();
      }
    } catch (error) {
      console.error('Error marking content complete:', error);
      throw error;
    }
  };

  // Handle answer submission
  const handleSubmitAnswer = async (contentId: number, answer: string) => {
    try {
      const updatedContent = await apiService.submitAnswer(contentId, answer);

      // Update the content in moduleContents
      setModuleContents(prev => {
        const newContents = { ...prev };
        Object.keys(newContents).forEach(moduleId => {
          newContents[parseInt(moduleId)] = newContents[parseInt(moduleId)].map(item =>
            item.id === contentId ? updatedContent : item
          );
        });
        return newContents;
      });

      // No need to update selected content as we're showing all content

      if (onContentUpdate) {
        onContentUpdate();
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      throw error;
    }
  };

  // Get icon for content type
  const getContentIcon = (content: ContentResponse) => {
    if (isVideoContent(content)) {
      return <Play className="h-4 w-4" />;
    } else if (isImageContent(content)) {
      return <ImageIcon className="h-4 w-4" />;
    } else if (isMultipleChoiceQuestionContent(content) || isMatchingQuestionContent(content)) {
      return <HelpCircle className="h-4 w-4" />;
    } else {
      return <FileText className="h-4 w-4" />;
    }
  };

  // Get content type label
  const getContentTypeLabel = (content: ContentResponse) => {
    if (isVideoContent(content)) return 'Video';
    if (isImageContent(content)) return 'Image';
    if (isMultipleChoiceQuestionContent(content) || isMatchingQuestionContent(content)) return 'Question';
    return 'Text';
  };

  // Check if content is completed
  const isContentCompleted = (content: ContentResponse) => {
    if (isMultipleChoiceQuestionContent(content)) {
      return content.userAnswer !== undefined && content.userAnswer !== null;
    }
    return content.isComplete === true;
  };

  // Render individual content item
  const renderContentItem = (content: ContentResponse) => {
    if (isMultipleChoiceQuestionContent(content)) {
      return usePreviewBlocks ? (
        <PreviewMultipleChoiceQuestionContentBlock
          content={content}
          onSubmitAnswer={handleSubmitAnswer}
          isInteractive={!isPreviewMode}
        />
      ) : (
        <MultipleChoiceQuestionContentBlock
          content={content}
          onSubmitAnswer={handleSubmitAnswer}
          isInteractive={!isPreviewMode}
        />
      );
    } else if (isMatchingQuestionContent(content)) {
      return usePreviewBlocks ? (
        <PreviewMatchingQuestionContentBlock
          content={content}
          onSubmitAnswer={handleSubmitAnswer}
          isInteractive={!isPreviewMode}
        />
      ) : (
        <MatchingQuestionContentBlock
          content={content}
          onSubmitAnswer={handleSubmitAnswer}
          isInteractive={!isPreviewMode}
        />
      );
    } else if (isVideoContent(content)) {
      return usePreviewBlocks ? (
        <PreviewVideoContentBlock
          content={content}
          onComplete={handleContentComplete}
          isInteractive={!isPreviewMode}
        />
      ) : (
        <VideoContentBlock
          content={content}
          onComplete={handleContentComplete}
          isInteractive={!isPreviewMode}
        />
      );
    } else if (isImageContent(content)) {
      return usePreviewBlocks ? (
        <PreviewImageContentBlock
          content={content}
          onComplete={handleContentComplete}
          isInteractive={!isPreviewMode}
        />
      ) : (
        <ImageContentBlock
          content={content}
          onComplete={handleContentComplete}
          isInteractive={!isPreviewMode}
        />
      );
    } else {
      return usePreviewBlocks ? (
        <PreviewTextContentBlock
          content={content}
          onComplete={handleContentComplete}
          isInteractive={!isPreviewMode}
        />
      ) : (
        <TextContentBlock
          content={content}
          onComplete={handleContentComplete}
          isInteractive={!isPreviewMode}
        />
      );
    }
  };

  // Render module content (all content items for the selected module)
  const renderModuleContent = () => {
    if (!selectedModule) {
      return (
        <div className="flex items-center justify-center h-full text-center">
          <div>
            <BookOpen className="h-16 w-16 text-[var(--muted-foreground)] mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2 text-[var(--primary)]">Select a Module to Begin</h3>
            <p className="text-[var(--muted-foreground)]">
              Choose a module from the sidebar to start learning
            </p>
          </div>
        </div>
      );
    }

    const moduleContent = moduleContents[selectedModule.id];
    
    if (loadingContent[selectedModule.id]) {
      return (
        <div className="flex items-center justify-center h-full text-center">
          <div>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--primary)] mx-auto mb-4"></div>
            <p className="text-[var(--muted-foreground)]">Loading module content...</p>
          </div>
        </div>
      );
    }

    if (!moduleContent || moduleContent.length === 0) {
      return (
        <div className="flex items-center justify-center h-full text-center">
          <div>
            <BookOpen className="h-16 w-16 text-[var(--muted-foreground)] mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2 text-[var(--primary)]">No Content Available</h3>
            <p className="text-[var(--muted-foreground)]">
              This module doesn't have any content yet
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        {/* Module Header */}
        <div className="border-b border-[var(--border)] pb-4">
          <h1 className="text-3xl font-bold text-[var(--primary)] mb-2">
            {selectedModule.title}
          </h1>
        </div>

        {/* All Content Items */}
        {moduleContent.map((content) => (
          <div 
            key={content.id} 
            id={`content-${content.id}`}
            className="scroll-mt-6"
          >
            {/* Content Header */}
            <div className="mb-4 flex items-center gap-3">
              <div className="flex items-center gap-2">
                {getContentIcon(content)}
                <h2 className="text-xl font-semibold text-[var(--primary)]">
                  {content.title}
                </h2>
              </div>
              {isContentCompleted(content) && (
                <CheckCircle className="h-5 w-5 text-green-600" />
              )}
            </div>

            {/* Content Item */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 mb-6">
              {renderContentItem(content)}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex h-full bg-[var(--background)]">
      {/* Sidebar */}
      <div className="w-80 border-r border-[var(--border)] bg-[var(--card)] overflow-y-auto">
        {/* Header */}
        <div className="p-4 border-b border-[var(--border)]">
          {showBackButton && onBackClick && (
            <Button
              onClick={onBackClick}
              variant="ghost"
              size="sm"
              className="mb-3 text-[var(--primary)]"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Course
            </Button>
          )}
          <h2 className="font-bold text-lg text-[var(--primary)] mb-1">{course?.title}</h2>
          {showStudentView && (
                          <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                <User className="h-4 w-4" />
                <span>{viewerRole}</span>
              </div>
          )}
        </div>

        {/* Modules List */}
        <div className="p-4">
          {modules.length > 0 ? (
            <div className="space-y-2">
              {modules.map((module, index) => (
                <div key={module.id}>
                  {/* Module Header */}
                  <div
                    className={`p-3 cursor-pointer transition-colors flex items-center justify-between rounded-lg ${
                      selectedModule?.id === module.id
                        ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                        : 'hover:bg-[var(--muted)]'
                    }`}
                    onClick={() => handleModuleSelect(module)}
                  >
                    <div className="flex items-center gap-2">
                      <h3 className={`font-medium text-sm ${
                        selectedModule?.id === module.id
                          ? 'text-[var(--primary-foreground)]'
                          : 'text-[var(--primary)]'
                      }`}>
                        Module {index + 1}: {module.title}
                      </h3>
                      {module.progress === 100 && (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      )}
                    </div>
                    {moduleContents[module.id]?.length > 0 && (
                      <span className={`text-xs px-2 py-1 rounded-full min-w-[20px] text-center ${
                        selectedModule?.id === module.id
                          ? 'bg-[var(--primary-foreground)] text-[var(--primary)]'
                          : 'bg-gray-500 text-white'
                      }`}>
                        {moduleContents[module.id].length}
                      </span>
                    )}
                  </div>

                  {/* Content Navigation (only show for selected module) */}
                  {selectedModule?.id === module.id && moduleContents[module.id]?.length > 0 && (
                    <div className="ml-4 mt-2 space-y-1">
                      <div className="text-xs font-medium text-[var(--muted-foreground)] mb-2 uppercase tracking-wide">
                        Quick Navigation
                      </div>
                      {moduleContents[module.id].map((content) => (
                        <div
                          key={content.id}
                          className="p-2 cursor-pointer transition-colors flex items-center gap-2 hover:bg-[var(--muted)] rounded text-sm"
                          onClick={() => handleContentSelect(content)}
                        >
                          {getContentIcon(content)}
                          <span className="text-[var(--primary)] underline decoration-1 underline-offset-2 flex-1">
                            {content.title}
                          </span>
                          {isContentCompleted(content) && (
                            <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <BookOpen className="h-8 w-8 text-[var(--muted-foreground)] mx-auto mb-2" />
              <p className="text-sm text-[var(--muted-foreground)]">No modules available</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {renderModuleContent()}
        </div>
      </div>
    </div>
  );
};

export default CourseView; 