#!/usr/bin/env python3
"""
Aplicação desktop (Tkinter) para impressão de etiquetas - Área Infantil
Igreja Celeiro São Paulo. Imprime na Brother QL-800.
"""

import tkinter as tk
from tkinter import ttk, messagebox
from datetime import datetime
import sys

from etiqueta import imprimir_etiqueta


class AppEtiquetas(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Celeiro São Paulo - Departamento Infantil | Etiquetas")
        self.geometry("450x420")
        self.resizable(True, True)

        # Estilo
        self.configure(bg="#f5f5f5")
        style = ttk.Style()
        style.theme_use("aqua" if sys.platform == "darwin" else "clam")

        # Container principal
        main = ttk.Frame(self, padding=20)
        main.pack(fill=tk.BOTH, expand=True)

        # Cabeçalho
        titulo = ttk.Label(
            main,
            text="Celeiro São Paulo",
            font=("Helvetica", 18, "bold"),
        )
        titulo.pack(pady=(0, 5))

        subtitulo = ttk.Label(
            main,
            text="Departamento Infantil – Impressão de Etiquetas",
            font=("Helvetica", 12),
            foreground="gray",
        )
        subtitulo.pack(pady=(0, 25))

        # Campos do formulário
        campos_frame = ttk.Frame(main)
        campos_frame.pack(fill=tk.X, pady=5)

        ttk.Label(campos_frame, text="Nome:", font=("Helvetica", 11)).pack(
            anchor=tk.W
        )
        self.entry_nome = ttk.Entry(campos_frame, font=("Helvetica", 14), width=35)
        self.entry_nome.pack(fill=tk.X, pady=(2, 15))
        self.entry_nome.focus()

        ttk.Label(campos_frame, text="Data:", font=("Helvetica", 11)).pack(anchor=tk.W)
        self.entry_data = ttk.Entry(campos_frame, font=("Helvetica", 14), width=20)
        self.entry_data.pack(fill=tk.X, pady=(2, 15))
        self.entry_data.insert(0, datetime.now().strftime("%d/%m/%Y"))

        ttk.Label(campos_frame, text="Responsável:", font=("Helvetica", 11)).pack(
            anchor=tk.W
        )
        self.entry_pai = ttk.Entry(campos_frame, font=("Helvetica", 14), width=35)
        self.entry_pai.pack(fill=tk.X, pady=(2, 15))

        # Botão imprimir
        self.btn_imprimir = ttk.Button(
            main,
            text="🖨️  Imprimir Etiqueta",
            command=self._on_imprimir,
        )
        self.btn_imprimir.pack(pady=25, ipadx=20, ipady=8)

        # Status
        self.label_status = ttk.Label(main, text="", foreground="gray")
        self.label_status.pack(pady=5)

        # Enter para imprimir
        self.bind("<Return>", lambda e: self._on_imprimir())

    def _on_imprimir(self):
        self.label_status.config(text="Imprimindo...")
        self.update_idletasks()
        self.btn_imprimir.config(state=tk.DISABLED)

        ok, msg = imprimir_etiqueta(
            self.entry_nome.get(),
            self.entry_data.get(),
            self.entry_pai.get(),
        )

        self.btn_imprimir.config(state=tk.NORMAL)
        self.label_status.config(text="")

        if ok:
            messagebox.showinfo("Sucesso", msg)
            self.entry_nome.delete(0, tk.END)
            self.entry_nome.focus()
        else:
            messagebox.showerror("Erro", msg)


def main():
    app = AppEtiquetas()
    app.mainloop()


if __name__ == "__main__":
    main()
