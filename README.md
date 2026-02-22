# Etiquetas - Área Infantil

Aplicação para impressão de etiquetas na **Brother QL-800** para a área infantil da **Igreja Celeiro São Paulo**.

Cada etiqueta contém:
- Nome da criança
- Data
- Nome do pai/responsável

---

## Onde está hospedado?

**Por defeito: em lado nenhum na internet.** A app web não usa domínio nem servidor externo.

- **Onde corre:** no **seu próprio computador** — aquele onde fazes `python app.py` e onde a impressora está ligada por USB.
- Esse computador funciona como “servidor”: só está acessível **na tua rede local** (Wi‑Fi de casa/igreja). Outros dispositivos na mesma rede abrem o endereço **http://IP_DO_COMPUTADOR:5000** (ex.: `http://192.168.1.10:5000`).
- **Não fica** na nuvem, na Render, na Vercel nem em mais nenhum sítio, a menos que decidas fazer deploy (opcional, só para descarregar etiquetas).

Resumo: **hospedagem = o teu PC** (ou o Mac/PC que tiver a QL-800 ligada).

---

## Formas de usar
- **App web** (recomendado): roda na máquina ligada à impressora; qualquer dispositivo na rede acede pelo browser.
- **App desktop** (Tkinter): `python etiquetas_area_infantil.py`.

---

## Requisitos

- **Python 3.9+**
- **Brother QL-800** conectada via USB (para imprimir)
- **macOS:** `brew install libusb`
- **Linux:** `sudo apt install libusb-1.0-0` (ou equivalente)

---

## App web (rodar na máquina com a impressora)

1. Na pasta do projeto, ative o ambiente virtual e instale as dependências:

   ```bash
   cd Imprimir
   python3 -m venv venv
   source venv/bin/activate   # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. Conecte a QL-800 via USB, desative o modo "Editor Lite" se estiver ativo (botão até o LED apagar).

3. Inicie o servidor:

   ```bash
   python app.py
   ```

4. Abra no browser:
   - **Nesta máquina:** http://127.0.0.1:5000
   - **Noutro telemóvel/PC na mesma rede:** http://IP_DA_MAQUINA:5000  
     (Ex.: http://192.168.1.10:5000 — veja o IP em Preferências de Rede / `ifconfig`.)

Qualquer dispositivo na rede pode preencher o formulário e imprimir na QL-800 ligada a essa máquina. O botão **Descarregar etiqueta** gera um PNG para guardar ou imprimir noutra impressora.

---

## Deploy gratuito (só descarregar etiqueta)

Se quiser um domínio público **só para gerar e descarregar** a imagem da etiqueta (sem impressão na QL-800), pode usar um serviço gratuito:

- **Render (free):** crie conta em [render.com](https://render.com), New → Web Service, conecte o repositório, definindo:
  - Build: `pip install -r requirements.txt`
  - Start: `gunicorn -b 0.0.0.0:$PORT app:app`
- Adicione ao `requirements.txt`: `gunicorn`

Terá um URL tipo `https://seu-app.onrender.com`. Aí o botão **Imprimir** não funcionará (não há impressora), mas **Descarregar etiqueta** funciona. A impressão continua a ser feita na máquina onde corre `python app.py` com a QL-800 ligada.

---

## App desktop (Tkinter)

```bash
python etiquetas_area_infantil.py
```

Uso igual: preencher nome, data, responsável e clicar em Imprimir Etiqueta.

---

## Tamanho das etiquetas

Configurado para **29x90mm** (306x991 px). Para outro rolo, altere `LABEL_TYPE` em `etiqueta.py`. Lista de tamanhos: `brother_ql info labels`.

---

## Resolução de problemas

- **Impressora não encontrada:** USB ligado, impressora ligada, modo Editor Lite desativado.
- **Erro de permissão USB (Linux):** regras udev ou executar com permissões adequadas.
- **Outra máquina não acede:** confirme que o servidor está em `0.0.0.0:5000` e que a firewall permite a porta 5000.
