// Utility functions for managing image content in localStorage
// This is a temporary solution until backend integration is complete

import { Image } from '@/types/backend-api';

const STORAGE_PREFIX = 'imageContent_module_';

export interface StoredImageContent extends Omit<Image, 'id'> {
  id: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Save image content to localStorage for a specific module
 */
export function saveImageContent(moduleId: number, imageContent: Omit<StoredImageContent, 'id' | 'createdAt' | 'updatedAt'>): StoredImageContent {
  const storageKey = `${STORAGE_PREFIX}${moduleId}`;
  const id = Date.now();
  const timestamp = new Date().toISOString();
  
  const fullImageContent: StoredImageContent = {
    ...imageContent,
    id,
    createdAt: timestamp,
    updatedAt: timestamp
  };
  
  // Get existing content
  const existingContent = getImageContentByModule(moduleId);
  const updatedContent = [...existingContent, fullImageContent];
  
  // Save to localStorage
  localStorage.setItem(storageKey, JSON.stringify(updatedContent));
  
  return fullImageContent;
}

/**
 * Get all image content for a specific module
 */
export function getImageContentByModule(moduleId: number): StoredImageContent[] {
  const storageKey = `${STORAGE_PREFIX}${moduleId}`;
  const storedContent = localStorage.getItem(storageKey);
  
  if (!storedContent) {
    return [];
  }
  
  try {
    return JSON.parse(storedContent);
  } catch (error) {
    console.error('Error parsing stored image content:', error);
    return [];
  }
}

/**
 * Update image content in localStorage
 */
export function updateImageContent(moduleId: number, contentId: number, updates: Partial<StoredImageContent>): boolean {
  const storageKey = `${STORAGE_PREFIX}${moduleId}`;
  const contentArray = getImageContentByModule(moduleId);
  
  const contentIndex = contentArray.findIndex(content => content.id === contentId);
  if (contentIndex === -1) {
    return false;
  }
  
  // Update the content
  contentArray[contentIndex] = {
    ...contentArray[contentIndex],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  
  // Save back to localStorage
  localStorage.setItem(storageKey, JSON.stringify(contentArray));
  return true;
}

/**
 * Delete image content from localStorage
 */
export function deleteImageContent(moduleId: number, contentId: number): boolean {
  const storageKey = `${STORAGE_PREFIX}${moduleId}`;
  const contentArray = getImageContentByModule(moduleId);
  
  const filteredContent = contentArray.filter(content => content.id !== contentId);
  
  if (filteredContent.length === contentArray.length) {
    return false; // Content not found
  }
  
  // Save updated array to localStorage
  localStorage.setItem(storageKey, JSON.stringify(filteredContent));
  return true;
}

/**
 * Get all image content across all modules (useful for debugging)
 */
export function getAllImageContent(): Record<number, StoredImageContent[]> {
  const result: Record<number, StoredImageContent[]> = {};
  
  // Loop through localStorage keys
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      const moduleId = parseInt(key.replace(STORAGE_PREFIX, ''));
      if (!isNaN(moduleId)) {
        result[moduleId] = getImageContentByModule(moduleId);
      }
    }
  }
  
  return result;
}

/**
 * Clear all image content for a specific module
 */
export function clearImageContentForModule(moduleId: number): void {
  const storageKey = `${STORAGE_PREFIX}${moduleId}`;
  localStorage.removeItem(storageKey);
}

/**
 * Clear all stored image content
 */
export function clearAllImageContent(): void {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      keys.push(key);
    }
  }
  
  keys.forEach(key => localStorage.removeItem(key));
}