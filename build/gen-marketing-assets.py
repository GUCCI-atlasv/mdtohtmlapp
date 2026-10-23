"""Render editable, code-drawn marketing artwork. Requires Pillow.
Run: python3 build/gen-marketing-assets.py
Override ASSET_FONT_DIR to use another directory containing Arial fonts.
PDF artwork is a workflow illustration, not a capture of a shipping converter.
"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import os, json
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets'
FONT = Path(os.environ.get('ASSET_FONT_DIR', '/System/Library/Fonts/Supplemental'))
BG, INK, MUTED, BRAND, LINE = '#faf9f6', '#191919', '#6d6b66', '#D97757', '#e5e1da'

def font(n, bold=False):
    return ImageFont.truetype(str(FONT / ('Arial Bold.ttf' if bold else 'Arial.ttf')), n)

def canvas(title, sub):
    im = Image.new('RGB', (1200,630), BG); d=ImageDraw.Draw(im)
    d.rounded_rectangle((48,35,91,78),8,INK)
    d.text((54,51),'HTML',font=font(11,True),fill=BRAND)
    d.text((105,43),'mdtohtml.app',font=font(25,True),fill=INK)
    d.text((48,112),title,font=font(52,True),fill=INK)
    d.text((50,180),sub,font=font(22),fill=MUTED)
    d.line((48,574,1152,574),fill=LINE,width=2)
    d.text((48,590),'DOCUMENT TOOLS / MADE SIMPLE',font=font(13,True),fill=MUTED)
    d.text((1000,590),'mdtohtml.app',font=font(16,True),fill=BRAND)
    return im,d

def panel(d,x,y,w,h,label,dark=False):
    d.rounded_rectangle((x,y,x+w,y+h),14,'#202321' if dark else '#ffffff',outline=LINE,width=2)
    d.text((x+24,y+18),label,font=font(14,True),fill='#d7a08a' if dark else MUTED)
    d.line((x,y+52,x+w,y+52),fill='#41433f' if dark else LINE,width=1)

def arrow(d,x,y):
    d.line((x,y,x+38,y),fill=BRAND,width=4)
    d.line((x+27,y-10,x+38,y,x+27,y+10),fill=BRAND,width=4)

def document(d,x,y,kind):
    if kind=='PDF':
        d.text((x,y),'Field notes',font=font(29,True),fill=INK)
        d.text((x,y+43),'A simpler way to work',font=font(18),fill=MUTED)
        d.line((x,y+79,x+318,y+79),fill=LINE,width=2)
        d.text((x,y+99),'Project checklist',font=font(21,True),fill=INK)
        d.text((x,y+138),'•  Gather ideas\n•  Share the next steps',font=font(18),fill=MUTED,spacing=12)
    else:
        lines = ['# Field notes','','A simpler way to work','','## Project checklist','- Gather ideas','- Share the next steps'] if kind=='Markdown' else ['<h1>Field notes</h1>','<p>A simpler way to work</p>','','<h2>Project checklist</h2>','<ul>','  <li>Gather ideas</li>','  <li>Share the next steps</li>','</ul>']
        for i,line in enumerate(lines):
            d.text((x,y+i*27),line,font=font(18),fill='#e6b29c' if line.startswith(('#','<')) else '#f4f1ea')

def conversion(src,dst,title=None,sub=None):
    im,d=canvas(title or f'{src} to {dst}',sub or 'From source to a clean, editable document.')
    panel(d,48,246,510,300,src.upper(),src!='PDF')
    panel(d,642,246,510,300,dst.upper(),dst!='PDF')
    document(d,74,319,src); document(d,668,319,dst); arrow(d,579,393)
    return im

assets=[]
def save(im,name,alt,priority='P1'):
    im.save(OUT/name,optimize=True)
    assets.append(dict(file='/assets/'+name,width=im.width,height=im.height,alt=alt,priority=priority))

for src,dst,priority in [('PDF','Markdown','P0'),('HTML','Markdown','P1'),('Markdown','PDF','P1'),('HTML','PDF','P1')]:
    save(conversion(src,dst),f'og-{src.lower()}-to-{dst.lower()}.png',f'{src} to {dst}: source and converted document illustration',priority)
save(conversion('PDF','Markdown','PDF in. Markdown out.','A sample document, side by side with its Markdown source.'),'pdf-to-markdown-demo.png','Sample PDF and matching Markdown shown side by side','P0')
im,d=canvas('Drop a PDF. Start editing.','PDF to Markdown / workflow preview')
panel(d,48,246,510,300,'01 / SELECT A PDF')
d.rounded_rectangle((79,319,524,515),12,'#faf5ef',outline=BRAND,width=2)
d.text((112,350),'PDF',font=font(36,True),fill=BRAND)
d.text((112,404),'Drop your document here',font=font(24,True),fill=INK)
d.text((112,451),'field-notes.pdf',font=font(20),fill=MUTED)
panel(d,642,246,510,300,'02 / PREVIEW MARKDOWN',True); document(d,668,319,'Markdown'); arrow(d,579,393)
# Preserve crisp artwork and the requested 16:9 hero canvas.
hero=Image.new('RGB',(1600,900),BG); hero.paste(im.resize((1600,840),Image.Resampling.LANCZOS),(0,30))
save(hero,'pdf-to-markdown-hero.png','PDF drop zone beside a Markdown preview; workflow illustration','P0')
im,d=canvas('The Markdown cheat sheet','Small syntax. Beautiful structure. Keep the essentials close.')
for i,(title,code,desc) in enumerate([('Headings','# Your next idea','Give every section a name.'),('Emphasis','**Make it bold**','Put the focus where it belongs.'),('Lists','- One clear step','Turn a plan into action.'),('Links','[Read more](url)','Connect the useful details.')]):
    x=48+(i%2)*568; y=244+(i//2)*158
    panel(d,x,y,536,140,title.upper())
    d.text((x+24,y+65),code,font=font(24,True),fill=BRAND)
    d.text((x+24,y+104),desc,font=font(17),fill=MUTED)
save(im,'markdown-cheatsheet-cover.png','Markdown cheat sheet with headings, emphasis, lists and links')
im,d=canvas('Your files stay in your browser.','Local document processing / no document upload')
panel(d,48,244,1104,303,'YOUR BROWSER')
for x,num,title,desc in [(82,'01','Open a file','From your device'),(451,'02','Convert locally','Inside the browser'),(820,'03','Save the result','Back to your device')]:
    d.text((x,321),num,font=font(20,True),fill=BRAND)
    d.text((x,358),title,font=font(28,True),fill=INK)
    d.text((x,405),desc,font=font(19),fill=MUTED)
arrow(d,386,382); arrow(d,755,382)
d.text((82,492),'Document workflow only. URL fetching and external resources may use the network.',font=font(17),fill=MUTED)
save(im,'privacy-no-upload.png','Local files flow from your device through browser conversion back to your device')
(OUT/'marketing-assets.json').write_text(json.dumps(assets,indent=2)+'\n')

print(f'Rendered {len(assets)} PNG assets')
