import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Paperclip, Loader2 } from "lucide-react";

/**
 * UploadButton Component
 * Hidden file input that triggers the upload callback for PDF files.
 *
 * @param {Object}   props
 * @param {Function} props.onUpload    - Called with the selected File
 * @param {boolean}  props.isUploading - Loading state (shows a spinner)
 */
export default function UploadButton({ onUpload, isUploading }) {
  const fileInputRef = useRef(null);

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    if (file) onUpload(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <>
      <input
        type="file"
        accept=".pdf"
        className="hidden"
        ref={fileInputRef}
        onChange={handleChange}
      />
      <Button
        variant="outline"
        size="icon"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        title="Upload a PDF"
        data-tour="upload"
        className="h-11 w-11 shrink-0 rounded-xl border-input bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        {isUploading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <Paperclip className="h-5 w-5" />
        )}
      </Button>
    </>
  );
}
