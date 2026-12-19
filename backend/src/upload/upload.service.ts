import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const EXTENSIONS: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
};

@Injectable()
export class UploadService {
    private readonly productsDir = join(process.cwd(), 'uploads', 'products');

    async saveProductImage(file: Express.Multer.File): Promise<string> {
        const fileName = `${randomUUID()}${EXTENSIONS[file.mimetype] ?? '.jpg'}`;
        await mkdir(this.productsDir, { recursive: true });
        await writeFile(join(this.productsDir, fileName), file.buffer);
        return `/uploads/products/${fileName}`;
    }

    async removeProductImage(url: string | null | undefined): Promise<void> {
        if (!url || !url.startsWith('/uploads/products/')) return;
        const fileName = url.split('/').pop()!;
        try {
            await unlink(join(this.productsDir, fileName));
        } catch {

        }
    }
}