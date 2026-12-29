---
title: 'SparkCTF week2 · 小蛇'
summary: ''
category: Reverse
subcategories: ['SparkCTF2026', 'week2']
event: SparkCTF
tags: ['逆向', 'Python', 'PyInstaller']
tools: ['DIE', 'pycdc']
publishedAt: 2026-12-29T12:33:00+08:00
---

py打包成exe文件

## 解题

### 分析

首先在die里面看文件

![屏幕截图 2026-12-29 113206](/images/sparkctf-week2-snake-01.png)

可以看到，文件通过pyinstaller打包

所以，要分析，需要先解包文件

解包过后，通过已知字符串，在解包文件里面搜索定位核心业务文件

定位到challenge.pyc

然后使用pycdc工具对pyc文件进行反编译

得到py文件

### 代码

```python
# Source Generated with Decompyle++
# File: challenge.pyc (Python 3.12)
'''
'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
'QWERTYUIOPASDFGHJKLZXCVBNMabcdefghijklmnopqrstuvwxyz9876543210+/'
'''
import base64
CUSTOM = 'QWERTYUIOPASDFGHJKLZXCVBNMabcdefghijklmnopqrstuvwxyz9876543210+/'
TARGET = 'c6dsfE1hUxXMBm0oGLNmDJFCJn1sPjdv'
KEY = b'm4nb0key'
INITIAL = 109

def chain(data):
    out = bytearray()
    prev = INITIAL
    for i, value in enumerate(data):
        value ^= KEY[i % len(KEY)] ^ prev
        out.append(value)
        prev = value
    return bytes(out)


def encode(data):
    normal = base64.b64encode(data).decode()
    return normal.translate(str.maketrans('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', CUSTOM))


def check(text):
    if len(text) == 30:
        len(text) == 30
        if text.startswith('flag{'):
            text.startswith('flag{')
            if text.endswith('}'):
                text.endswith('}')
    return encode(chain(text[5:-1].encode())) == TARGET


def main():
    text = input('Shift handoff passphrase: ').strip()
    if check(text):
        print('Handoff accepted. Source incident filed separately.')
        return None
    None('It still runs, so the cat says nothing is missing.')

if __name__ == '__main__':
    main()
    return None

```

十分简单的一个加密校验

### 解密

```py
import base64
C = 'QWERTYUIOPASDFGHJKLZXCVBNMabcdefghijklmnopqrstuvwxyz9876543210+/'
D = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
TARGET = 'c6dsfE1hUxXMBm0oGLNmDJFCJn1sPjdv'
KEY = b'm4nb0key'
prev = 109
bac = bytearray()
back=TARGET.translate(str.maketrans(C, D))
n = base64.b64decode(back)
for i , value in enumerate(n):
     p= value ^ KEY[i % len(KEY)] ^ prev
     bac.append(p)
     prev = value
print('flag{'+bac.decode()+'}')

```

输出

```
flag{s0urce_was_eaten_by_cat!}
```

***

## 总结

本题是pyinstaller打包的exe程序

先解包，再定位文件，反编译分析

***

就这样吧

