#!/usr/bin/env python3
"""
App web - Etiquetas Área Infantil | Celeiro São Paulo
Roda na máquina conectada à Brother QL-800; outros dispositivos acedem pela rede.
"""
import io
from datetime import datetime

from flask import Flask, request, jsonify, send_file, render_template

from etiqueta import criar_imagem_etiqueta, imprimir_etiqueta

app = Flask(__name__)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/etiqueta", methods=["POST"])
def api_etiqueta():
    """Gera a imagem da etiqueta e devolve como PNG (para download)."""
    data = request.get_json(force=True, silent=True) or {}
    nome = (data.get("nome_crianca") or "").strip()
    data_str = (data.get("data") or "").strip() or datetime.now().strftime("%d/%m/%Y")
    responsavel = (data.get("nome_pai") or "").strip()

    if not nome:
        return jsonify({"ok": False, "erro": "Nome da criança é obrigatório"}), 400

    try:
        img = criar_imagem_etiqueta(nome, data_str, responsavel)
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)
        return send_file(
            buf,
            mimetype="image/png",
            as_attachment=True,
            download_name=f"etiqueta_{nome.replace(' ', '_')}.png",
        )
    except Exception as e:
        return jsonify({"ok": False, "erro": str(e)}), 500


@app.route("/api/imprimir", methods=["POST"])
def api_imprimir():
    """Imprime na Brother QL-800 (só funciona na máquina com a impressora)."""
    data = request.get_json(force=True, silent=True) or {}
    nome = (data.get("nome_crianca") or "").strip()
    data_str = (data.get("data") or "").strip() or datetime.now().strftime("%d/%m/%Y")
    responsavel = (data.get("nome_pai") or "").strip()

    if not nome:
        return jsonify({"ok": False, "erro": "Nome da criança é obrigatório"}), 400

    ok, msg = imprimir_etiqueta(nome, data_str, responsavel)
    if ok:
        return jsonify({"ok": True, "mensagem": msg})
    return jsonify({"ok": False, "erro": msg}), 500


def main():
    # 0.0.0.0 = acessível de qualquer máquina na rede
    app.run(host="0.0.0.0", port=5000, debug=True)


if __name__ == "__main__":
    main()
