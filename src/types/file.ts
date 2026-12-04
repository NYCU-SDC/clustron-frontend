// Response of POST /api/files
export type UploadFileResponse = {
  id: string;
  filename: string;
  size: number;
};

// File extensions accepted by the FPGA bitstream upload form.
export const BITSTREAM_EXTENSIONS = [".bit"] as const;
