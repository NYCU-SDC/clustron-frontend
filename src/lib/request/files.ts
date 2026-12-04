import { api } from "@/lib/request/api";
import type { UploadFileResponse } from "@/types/file";

// POST /api/files (multipart/form-data, single "file" part)
export async function uploadFile(file: File): Promise<UploadFileResponse> {
  const body = new FormData();
  body.append("file", file);

  return api("/api/files", {
    method: "POST",
    body,
  });
}
