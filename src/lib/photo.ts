// Reduz e comprime a foto no navegador antes de enviar (WebP; JPEG onde não houver WebP).
export async function compressPhoto(file: File, maxSide: number): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  if (file.size > 12 * 1024 * 1024) throw new Error("A foto passa de 12 MB. Escolha uma foto menor.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Não conseguimos abrir essa foto. Envie em JPG ou PNG.");
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível preparar a foto neste navegador.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const [type, ext] of [["image/webp", "webp"], ["image/jpeg", "jpg"]] as const) {
    for (const q of [0.82, 0.72, 0.62]) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
      if (!blob || blob.type !== type) break;
      if (blob.size <= 900 * 1024) return { blob, ext };
    }
  }
  throw new Error("Não foi possível comprimir a foto. Tente outra imagem.");
}
