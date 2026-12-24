---
title: 'ECC · BSGS'
summary: 'ECC 的点加法、ElGamal 式加密和六个攻击面梳理，接着用区间 BSGS 打 SparkCTF week3 的 easy_ecc：私钥只有 30 位。'
category: Crypto
tags: ['密码学', 'ECC', 'BSGS', 'SageMath']
tools: ['SageMath', 'Python']
publishedAt: 2026-12-24T11:55:00+08:00
---

**ECC**椭圆曲线

**点加法**

椭圆曲线群里的运算

定义**P+Q+R=O**

其中，**O**是单位元，则**P+Q=-R**

过**P、Q**的直线交曲线于一点**R**，再对**R**关于x轴取反，得**-R**

![ecc_add](/images/ecc-bsgs-01.png)

![ecc_double](/images/ecc-bsgs-02.png)

基于ECC的密码学问题，安全性由离散对数保障

取一个基点**G**，基点的阶**n**，私钥**d**（随机整数，[1,n]）

椭圆曲线
$$
E:\ y^2=x^3+ax+b \pmod p
$$
参数**a**，**b**，**p**(大素数)

**密钥生成**

生成公钥**Q**
$$
Q=dG
$$
**加密**

取随机数，生成密文1`rG`，掩码`rQ`
$$
C_1=rG,\qquad C_2=M+rQ
$$
密文1和密文2组合为密文

**解密**
$$
M=C_2-dC_1
$$
解密原理
$$
dC_1=d(rG)=(dr)G=(rd)G=r(dG)=rQ
$$
**攻击点**

1.奇异曲线
$$
4a^3+27b^2\equiv0\pmod p
$$
2.异常曲线
$$
\#E=p
$$
3.嵌入度k小
$$
k=\mathrm{ord}_n(p)小
$$
4.#E光滑

Pohlig-Hellman

5.余因子h>1

6.非结构问题

> 弱私钥BSGS
>
> 部分位已知HNP
>
> 伪随机数PRNG
>
> 无效点，侧信道

***

## ECC-弱密钥BSGS

### 分析

源码

```py
from Crypto.Util.number import *  # type: ignore
from hashlib import sha256
from sage.all import *
from secret import flag

p = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff
a = 0xffffffff00000001000000000000000000000000fffffffffffffffffffffffc
b = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b

E = EllipticCurve(GF(p), [a, b])


# ============================================================
# Generate challenge
# ============================================================

G = E.random_point()

# Intentionally weak private key
k = getPrime(30)

K = k * G

# Hidden message point
m = E.random_point()

r = getPrime(256)

c1 = m + r * K
c2 = r * G


mx = int(m[0])
my = int(m[1])

target = sha256(str(mx + my).encode()).hexdigest()


print("=" * 60)
print("                 ECC Challenge")
print("=" * 60)

print()
print("Curve parameters:")
print(f"p = {p}")
print(f"a = {a}")
print(f"b = {b}")

print()
print("Public parameters:")
print(f"G = {G}")
print(f"K = {K}")

print()
print("Ciphertext:")
print(f"c1 = {c1}")
print(f"c2 = {c2}")

print()
print("Can you recover the hidden point?")
print("Submit SHA256(m.x + m.y) to obtain the flag.")
print()


# ============================================================
# Interactive verification
# ============================================================

while True:

    print("----------------------------------------")
    print("[1] Submit answer")
    print("[2] Exit")
    print("----------------------------------------")

    choice = input(">>> ").strip()

    if choice == "1":

        user_answer = input("SHA256(m.x + m.y) >>> ").strip().lower()

        if user_answer == target:
            print()
            print("[+] Correct!")
            print(f"[+] Flag: {flag}")
            print()
            break

        else:
            print()
            print("[-] Wrong answer.")
            print()

    elif choice == "2":

        print("[*] Goodbye.")
        break

    else:

        print("[!] Invalid option.")
```

题目提示了，结构没问题，去看数据

源码里面也有提示

```py
# Intentionally weak private key
k = getPrime(30)
```

可以看到，私钥只有30位，范围在
$$
(2^{29},2^{30}]
$$
典型的**BSGS**

**BSGS** baby step，giant step

原式**Q=dG**

要解**d**，是离散对数问题，很困难

但是，可以将d改写一下，变成
$$
d=i*m0+j
$$

$$
Q=(i*m0+j)G
$$

$$
Q=im0G+jG
$$

$$
Q-i(m0G)=jG
$$

（这里的-等价于加逆，由于在这个加法群里面，逆是关于x轴取反，所以+逆==-）

其中，**m0 = isqrt(n - 1) + 1**，**i属于[0,m0)**，**j属于[0,m0)**

这样，就把原本要在**[1,n]**,**n=ord(G)**里面搜索的**d**，变成了先建**jG**表，然后再用左边的去匹配

匹配方式是哈希查找

这样，就大大缩减了计算量，原本需要枚举**n**次，现在只需要最多枚举**2m0+1**次，差了一个平方级

**建Baby表**

```python
 baby={}
    cur=E(0)
    for j in range(m0):
        baby[cur] = j
        cur+=G
```

**Giant查找**

```py
cur=Q
    for i in range(m0+1):
        if cur in baby:
            k=i*m0+baby[cur]
            if k<L:
               k+=lo
               break
        cur-=m0*G
```

### 解密

```py
from sage.all import *
from hashlib import sha256

p = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff
a = 0xffffffff00000001000000000000000000000000fffffffffffffffffffffffc
b = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b
G  = (90380334586419251344838353412507561884984298165887348679062436879598218634584, 46135169993214957817008093316943562236247010680499944559632303299330244851984)
K  = (24583999450648725502328590188913934244824612073735549458599179573042213277539, 97201809621754426699300550969483958816059602790769343301217952565232970926582)

c1 = (20052259120790601759360368360689189789748489765103952229602436725553085916629, 76821098120862100185389097034684691043755186796766158180604725735709930385326)
c2 = (64906334248668437405382910174695229025057605728578584196703635926477303466947, 50334221604974278780094845466494356342348340809565248027859855399229716981174)

E = EllipticCurve(GF(p), [a, b])
G, K, c1, c2 = E(*G), E(*K), E(*c1), E(*c2)
n = G.order()
lo=2**29
hi=2**30-1
L=hi-lo+1
m0 = isqrt(L - 1) + 1

#baby
baby={}
cur=E(0)
for j in range(m0):
    baby[cur] = j
    cur = cur + G
#giant
k=None

cur=K-lo*G
for i in range(m0):
    if cur in baby:
        k=i*m0+baby[cur]
        if k<L:
            k+=lo
            break
    cur-=m0*G
if k==None:
    print("未命中")
else:
    m=c1-c2*k
    mx,my=int(m[0]),int(m[1])
    h = sha256(str(mx + my).encode()).hexdigest()
    print(h)
```

输出

```
f701a0847ac6c0b65e593eaf62f5adc91e920f7817118c08067f4c7ea544d5b8
```

输出通过，将代码代回源码，用程序当时生成的数据解出target，并输入回程序

```py
from Crypto.Util.number import *  # type: ignore
from hashlib import sha256
from sage.all import *
from secret import flag

p = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff
a = 0xffffffff00000001000000000000000000000000fffffffffffffffffffffffc
b = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b

E = EllipticCurve(GF(p), [a, b])


# ============================================================
# Generate challenge
# ============================================================

G = E.random_point()

# Intentionally weak private key
k = getPrime(30)

K = k * G

# Hidden message point
m = E.random_point()

r = getPrime(256)

c1 = m + r * K
c2 = r * G
#解密部分如下
G, K, c1, c2 = E(*G), E(*K), E(*c1), E(*c2)
n = G.order()
lo=2**29
hi=2**30-1
L=hi-lo+1
m0 = isqrt(L - 1) + 1

#baby
baby={}
cur=E(0)
for j in range(m0):
    baby[cur] = j
    cur = cur + G
#giant
k=None

cur=K-lo*G
s=m0*G
for i in range(m0):
    if cur in baby:
        k=i*m0+baby[cur]
        if k<L:
            k+=lo
            break
    cur-=s
if k==None:
    print("未命中")
else:
    m=c1-c2*k
    mx = int(m[0])
    my = int(m[1])
    target = sha256(str(mx + my).encode()).hexdigest()
    print(target)
#如果解出，直接将解密结果打印出来
print("=" * 60)
print("                 ECC Challenge")
print("=" * 60)

print()
print("Curve parameters:")
print(f"p = {p}")
print(f"a = {a}")
print(f"b = {b}")

print()
print("Public parameters:")
print(f"G = {G}")
print(f"K = {K}")

print()
print("Ciphertext:")
print(f"c1 = {c1}")
print(f"c2 = {c2}")

print()
print("Can you recover the hidden point?")
print("Submit SHA256(m.x + m.y) to obtain the flag.")
print()


# ============================================================
# Interactive verification
# ============================================================

while True:

    print("----------------------------------------")
    print("[1] Submit answer")
    print("[2] Exit")
    print("----------------------------------------")

    choice = input(">>> ").strip()

    if choice == "1":

        user_answer = input("SHA256(m.x + m.y) >>> ").strip().lower()

        if user_answer == target:
            print()
            print("[+] Correct!")
            print(f"[+] Flag: {flag}")
            print()
            break

        else:
            print()
            print("[-] Wrong answer.")
            print()

    elif choice == "2":

        print("[*] Goodbye.")
        break

    else:

        print("[!] Invalid option.")
```

输出

```py
01be3ca33591befb3cacb7e51329192e454a9d9da2bb8deac43a5e390fa217bb
============================================================
                 ECC Challenge
============================================================

Curve parameters:
p = 115792089210356248762697446949407573530086143415290314195533631308867097853951
a = 115792089210356248762697446949407573530086143415290314195533631308867097853948
b = 41058363725152142129326129780047268409114441015993725554835256314039467401291

Public parameters:
G = (105178895968428162648929044102748712486897731073114767203586515787617598748865 : 10927060592261895498741615152184896743120001419217074609500942845032579302222 : 1)
K = (81319909521136199882411504788030823022561710339494236528508300131515877155424 : 97637164377637552717500527927888380159589908981069141897110514534302603790410 : 1)

Ciphertext:
c1 = (14584896942083978380740124728209567275433700186460439650967627440271394944390 : 30322119583903182494679659814504945943504256630734202396344669147876755138743 : 1)
c2 = (59282408255453166663649405836699408550377910595606279414335128186539872485197 : 81207377336522216496158109116472551983223637216320931221752254730752454122295 : 1)

Can you recover the hidden point?
Submit SHA256(m.x + m.y) to obtain the flag.

----------------------------------------
[1] Submit answer
[2] Exit
----------------------------------------
>>> 1
SHA256(m.x + m.y) >>> 01be3ca33591befb3cacb7e51329192e454a9d9da2bb8deac43a5e390fa217bb

[+] Correct!
[+] Flag: b'flag{local_test_fake_flag_not_real}'
```

由于环境关闭，所以是本地flag验证

***

## 总结

新的概念什么的蛮多的，像这些点群，点加法，虽然大概明白了一点点，但感觉不是很明白

写解密时也出了很多问题，

基于ECC群内点的表示的问题，坐标平移的问题等，

现在不一一列举，等多接触一些，总结明白了再说

其他类型后面再去接触

***

就这样吧
