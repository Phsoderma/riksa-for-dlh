import { NextRequest } from "next/server";
import { GET as handler } from "@/app/api/v1/sppg/[sppg_id]/sampah/route";

export async function GET(req: NextRequest) {
  return handler(req, { params: Promise.resolve({ sppg_id: undefined }) });
}
