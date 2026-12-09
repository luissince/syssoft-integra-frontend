use image::{imageops, load_from_memory};

use crate::escpos::models::DitherAlgorithm;

// ========== INICIALIZACIÓN ==========

// Inicializar impresora
pub fn initialize() -> Vec<u8> {
    vec![0x1B, 0x40]
}

// ========== ALINEACIÓN ==========
// Alineación
pub fn align_left() -> Vec<u8> {
    vec![0x1B, 0x61, 0x00]
}

pub fn align_center() -> Vec<u8> {
    vec![0x1B, 0x61, 0x01]
}

pub fn align_right() -> Vec<u8> {
    vec![0x1B, 0x61, 0x02]
}

// ========== TEXTO ==========

// Texto
pub fn text(value: &str) -> Vec<u8> {
    value.as_bytes().to_vec()
}

// Negrita
pub fn bold(enabled: bool) -> Vec<u8> {
    vec![0x1B, 0x45, enabled as u8]
}

// ========== TAMAÑO DE CARACTERES ==========

// Tamaño de texto
pub fn text_size(width: u8, height: u8) -> Vec<u8> {
    let width = width.clamp(1, 8);
    let height = height.clamp(1, 8);

    vec![0x1D, 0x21, ((width - 1) << 4) | (height - 1)]
}

// Tamaño normal
pub fn text_size_normal() -> Vec<u8> {
    vec![0x1D, 0x21, 0x00]
}

// ========== LÍNEAS Y ESPACIADO ==========

// Subrayado
pub fn underline(enabled: bool) -> Vec<u8> {
    vec![0x1B, 0x2D, enabled as u8]
}

// Salto de línea
pub fn newline() -> Vec<u8> {
    vec![0x0A]
}

// Avanzar papel
pub fn feed(lines: u8) -> Vec<u8> {
    vec![0x1B, 0x64, lines]
}

// ========== CORTE DE PAPEL ==========

// Cortar papel (corte parcial)
pub fn cut() -> Vec<u8> {
    vec![0x1D, 0x56, 0x01]
}

// Corte total
pub fn cut_full() -> Vec<u8> {
    vec![0x1D, 0x56, 0x00]
}

// Corte con avance
pub fn cut_with_feed(lines: u8) -> Vec<u8> {
    vec![0x1D, 0x56, 0x42, lines]
}

// ========== CAJÓN DE DINERO ==========

// Abrir cajón 1
pub fn open_drawer_1() -> Vec<u8> {
    vec![0x1B, 0x70, 0x00, 0x19, 0xFA]
}

// Abrir cajón 2
pub fn open_drawer_2() -> Vec<u8> {
    vec![0x1B, 0x70, 0x01, 0x19, 0xFA]
}

// ========== QR CODE ==========

// modelo
pub fn qr_code_model() -> Vec<u8> {
    vec![0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00]
}

// size: 1-16 (1 = más pequeño)
pub fn qr_code_size(size: u8) -> Vec<u8> {
    vec![
        0x1D, 0x28, 0x6B, 0x03, 0x00,
        0x31, 0x43, size,
    ]
}

// level: 48(L), 49(M), 50(Q), 51(H)
pub fn qr_code_error_correction(level: u8) -> Vec<u8> {
    vec![
        0x1D, 0x28, 0x6B, 0x03, 0x00,
        0x31, 0x45, level,
    ]
}

// Almacenar datos del QR
pub fn qr_code_store(data: &str) -> Vec<u8> {
    let data_bytes = data.as_bytes();
    let length = data_bytes.len() + 3;

    let mut cmd = Vec::with_capacity(8 + data_bytes.len());

    cmd.extend_from_slice(&[
        0x1D, // GS
        0x28, // (
        0x6B, // k
        (length & 0xFF) as u8,
        ((length >> 8) & 0xFF) as u8,
        0x31, // 1
        0x50, // P
        0x30, // 0
    ]);

    cmd.extend_from_slice(data_bytes);

    cmd
}

// Imprimir QR
pub fn qr_code_print() -> Vec<u8> {
    vec![
        0x1D, 0x28, 0x6B, 0x03,
        0x00, 0x31, 0x51, 0x30,
    ]
}

// ========== Imagen ==========

// Image
pub fn image_escpos(
    bytes: Vec<u8>,
    printer_width: u32,
    algorithm: DitherAlgorithm,
    threshold: Option<u8>,
) -> Result<Vec<u8>, String> {
    println!(
        "printer_width: {}, algorithm: {:?}, threshold: {:?}",
        printer_width, algorithm, threshold
    );

    let threshold = threshold.unwrap_or(128);

    let img = load_from_memory(&bytes).map_err(|e| e.to_string())?;

    // Redimensionar manteniendo proporciones.
    let original = img.to_rgb8();

    let height =
        (original.height() as f64 * printer_width as f64 / original.width() as f64).round() as u32;

    let resized = imageops::resize(
        &original,
        printer_width,
        height,
        imageops::FilterType::Lanczos3,
    );

    // Convertir a escala de grises.
    let mut pixels: Vec<f32> = Vec::with_capacity((printer_width * height) as usize);

    for y in 0..height {
        for x in 0..printer_width {
            let pixel = resized.get_pixel(x, y);

            let gray = 0.299 * pixel[0] as f32 + 0.587 * pixel[1] as f32 + 0.114 * pixel[2] as f32;

            pixels.push(gray);
        }
    }

    let width = printer_width as usize;
    let height_usize = height as usize;

    // Aplicar algoritmo seleccionado.
    match algorithm {
        // Umbral simple.
        DitherAlgorithm::Threshold => {
            for pixel in pixels.iter_mut() {
                *pixel = if *pixel < threshold as f32 {
                    0.0
                } else {
                    255.0
                };
            }
        }

        // Floyd-Steinberg.
        DitherAlgorithm::FloydSteinberg => {
            for y in 0..height_usize {
                for x in 0..width {
                    let index = y * width + x;

                    let old_pixel = pixels[index];
                    let new_pixel = if old_pixel < threshold as f32 {
                        0.0
                    } else {
                        255.0
                    };

                    let error = old_pixel - new_pixel;
                    pixels[index] = new_pixel;

                    if x + 1 < width {
                        pixels[index + 1] += error * 7.0 / 16.0;
                    }

                    if y + 1 < height_usize {
                        if x > 0 {
                            pixels[index + width - 1] += error * 3.0 / 16.0;
                        }

                        pixels[index + width] += error * 5.0 / 16.0;

                        if x + 1 < width {
                            pixels[index + width + 1] += error / 16.0;
                        }
                    }
                }
            }
        }

        // Atkinson.
        DitherAlgorithm::Atkinson => {
            for y in 0..height_usize {
                for x in 0..width {
                    let index = y * width + x;

                    let old_pixel = pixels[index];
                    let new_pixel = if old_pixel < threshold as f32 {
                        0.0
                    } else {
                        255.0
                    };

                    let error = (old_pixel - new_pixel) / 8.0;
                    pixels[index] = new_pixel;

                    let neighbors = [(1isize, 0isize), (2, 0), (-1, 1), (0, 1), (1, 1), (0, 2)];

                    for (dx, dy) in neighbors {
                        let nx = x as isize + dx;
                        let ny = y as isize + dy;

                        if nx >= 0 && nx < width as isize && ny >= 0 && ny < height_usize as isize {
                            let neighbor_index = ny as usize * width + nx as usize;

                            pixels[neighbor_index] += error;
                        }
                    }
                }
            }
        }
    }

    // Empaquetar píxeles en bytes.
    let width_bytes = width / 8;

    let mut raster = vec![0u8; width_bytes * height_usize];

    for y in 0..height_usize {
        for x in 0..width {
            if pixels[y * width + x] < 128.0 {
                let index = y * width_bytes + x / 8;
                let bit = 7 - (x % 8);

                raster[index] |= 1 << bit;
            }
        }
    }

    // Cabecera ESC/POS GS v 0.
    let mut output = vec![
        0x1D,
        0x76,
        0x30,
        0x00,
        (width_bytes & 0xFF) as u8,
        ((width_bytes >> 8) & 0xFF) as u8,
        (height_usize & 0xFF) as u8,
        ((height_usize >> 8) & 0xFF) as u8,
    ];

    output.extend_from_slice(&raster);
    output.push(0x0A);

    Ok(output)
}
