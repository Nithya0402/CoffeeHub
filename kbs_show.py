import io
s = io.open(r'C:\Users\DELL\Desktop\coffee shop\kbs_color_verify.html', encoding='utf-8').read()
i = s.find('<pre id="result">')
j = s.find('</pre>')
chunk = s[i+15:j]
io.open('kbs_out.txt', 'w', encoding='utf-8').write(chunk)
print('done')
