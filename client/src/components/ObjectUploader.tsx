import { useState, useRef } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (result: { successful: Array<{ name: string; type: string; url: string }> }) => void;
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * A simplified file upload component that handles file uploads to object storage.
 * 
 * Features:
 * - Renders as a customizable button that opens file selection
 * - Handles multiple file uploads
 * - Uploads directly to object storage using presigned URLs
 * - Provides upload progress feedback
 * 
 * @param props - Component props
 * @param props.maxNumberOfFiles - Maximum number of files allowed (default: 1)
 * @param props.maxFileSize - Maximum file size in bytes (default: 10MB)
 * @param props.onGetUploadParameters - Function to get upload parameters (method and URL)
 * @param props.onComplete - Callback function called when upload is complete
 * @param props.buttonClassName - Optional CSS class name for the button
 * @param props.children - Content to be rendered inside the button
 */
export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB default
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    if (files.length === 0) return;
    
    // Validate file count
    if (files.length > maxNumberOfFiles) {
      alert(`Máximo de ${maxNumberOfFiles} arquivo(s) permitido(s)`);
      return;
    }
    
    // Validate file sizes
    const oversizedFiles = files.filter(file => file.size > maxFileSize);
    if (oversizedFiles.length > 0) {
      alert(`Arquivo(s) muito grande(s). Tamanho máximo: ${Math.round(maxFileSize / 1024 / 1024)}MB`);
      return;
    }

    setIsUploading(true);
    
    try {
      const uploadResults = [];
      
      for (const file of files) {
        try {
          // Get upload URL
          const { url } = await onGetUploadParameters();
          
          // Upload file
          const response = await fetch(url, {
            method: "PUT",
            body: file,
            headers: {
              "Content-Type": file.type,
            },
          });
          
          if (response.ok) {
            uploadResults.push({
              name: file.name,
              type: file.type,
              url: url.split('?')[0], // Remove query parameters to get clean URL
            });
          } else {
            console.error(`Failed to upload ${file.name}:`, response.statusText);
          }
        } catch (error) {
          console.error(`Error uploading ${file.name}:`, error);
        }
      }
      
      if (uploadResults.length > 0) {
        onComplete?.({ successful: uploadResults });
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Erro ao fazer upload dos arquivos");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        multiple={maxNumberOfFiles > 1}
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        accept="*/*"
      />
      <Button 
        onClick={handleButtonClick} 
        className={buttonClassName}
        disabled={isUploading}
        type="button"
      >
        {isUploading ? "Enviando..." : children}
      </Button>
    </div>
  );
}
