"""
Lógica compartilhada para geração e impressão de etiquetas - Área Infantil.
Usado pela app web e pela app desktop.
"""
from pathlib import Path

LABEL_TYPE = "29x90"
LABEL_WIDTH = 991
LABEL_HEIGHT = 306


def criar_imagem_etiqueta(nome_crianca: str, data: str, nome_pai: str):
    """Cria uma imagem PIL com o conteúdo da etiqueta."""
    from PIL import Image, ImageDraw, ImageFont

    img = Image.new("RGB", (LABEL_WIDTH, LABEL_HEIGHT), color="white")
    draw = ImageDraw.Draw(img)

    margin_x = 40
    margin_y = 25
    line_height = 38

    # Fontes: macOS e Linux (para rodar em servidor gratuito também)
    font_paths = [
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/Library/Fonts/Arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        "/usr/share/fonts/TTF/DejaVuSans.ttf",
    ]
    bold_font_paths = [
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/Library/Fonts/Arial Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]

    font_nome_size = 52
    font_info_size = 32
    font_titulo_size = 28

    font_nome = None
    font_info = None
    font_titulo = None

    for path in font_paths:
        if Path(path).exists():
            try:
                font_nome = ImageFont.truetype(path, font_nome_size)
                font_info = ImageFont.truetype(path, font_info_size)
                break
            except OSError:
                continue

    for path in bold_font_paths:
        if Path(path).exists():
            try:
                if path.endswith(".ttc"):
                    font_titulo = ImageFont.truetype(path, font_titulo_size, index=1)
                else:
                    font_titulo = ImageFont.truetype(path, font_titulo_size)
                break
            except (OSError, TypeError):
                continue

    if font_nome is None:
        font_nome = ImageFont.load_default()
        font_info = ImageFont.load_default()
    if font_titulo is None:
        font_titulo = font_info

    y = margin_y

    titulo = "Celeiro São Paulo - Departamento Infantil"
    titulo_bbox = draw.textbbox((0, 0), titulo, font=font_titulo)
    titulo_w = titulo_bbox[2] - titulo_bbox[0]
    draw.text(
        ((LABEL_WIDTH - titulo_w) // 2, y),
        titulo,
        fill="black",
        font=font_titulo,
    )
    y += line_height + 12

    linha_nome = f"Nome: {nome_crianca}"
    nome_bbox = draw.textbbox((0, 0), linha_nome, font=font_nome)
    nome_w = nome_bbox[2] - nome_bbox[0]
    fonte_para_nome = font_nome
    if nome_w > LABEL_WIDTH - 2 * margin_x:
        alt_path = next((p for p in font_paths if Path(p).exists()), None)
        if alt_path:
            try:
                fonte_para_nome = ImageFont.truetype(alt_path, 42)
                nome_bbox = draw.textbbox((0, 0), linha_nome, font=fonte_para_nome)
                nome_w = nome_bbox[2] - nome_bbox[0]
            except OSError:
                pass
    draw.text(
        (margin_x, y),
        linha_nome,
        fill="black",
        font=fonte_para_nome,
    )
    y += line_height + 15

    data_texto = f"Data: {data}"
    draw.text((margin_x, y), data_texto, fill="black", font=font_info)
    y += line_height

    pai_texto = f"Responsável: {nome_pai}"
    draw.text((margin_x, y), pai_texto, fill="black", font=font_info)

    return img.convert("L")


def imprimir_etiqueta(nome_crianca: str, data: str, nome_pai: str) -> tuple[bool, str]:
    """Imprime a etiqueta na Brother QL-800. Só funciona na máquina com a impressora."""
    from datetime import datetime

    try:
        from brother_ql.conversion import convert
        from brother_ql.raster import BrotherQLRaster
        from brother_ql.backends.helpers import send, discover
    except ImportError as e:
        return False, f"Bibliotecas não instaladas: pip install -r requirements.txt — {e}"

    if not nome_crianca.strip():
        return False, "Por favor, digite o nome da criança."

    if not data.strip():
        data = datetime.now().strftime("%d/%m/%Y")

    try:
        img = criar_imagem_etiqueta(nome_crianca.strip(), data.strip(), nome_pai.strip())

        qlr = BrotherQLRaster("QL-800")
        instructions = convert(
            qlr=qlr,
            images=[img],
            label=LABEL_TYPE,
            rotate=90,
            threshold=70,
            cut=True,
            dither=False,
        )

        try:
            devices = discover(backend_identifier="pyusb")
            if not devices:
                return False, "Impressora QL-800 não encontrada. Conecte via USB e desative o modo Editor Lite."
            dev = devices[0]
            printer_id = dev.get("instance") if dev.get("instance") is not None else "usb://0x04f9:0x209b"
        except Exception as e:
            return False, f"Impressora não encontrada. Instale libusb (brew install libusb). — {e}"

        send(
            instructions=instructions,
            printer_identifier=printer_id,
            backend_identifier="pyusb",
            blocking=True,
        )

        return True, "Etiqueta impressa com sucesso!"

    except Exception as e:
        return False, str(e)
