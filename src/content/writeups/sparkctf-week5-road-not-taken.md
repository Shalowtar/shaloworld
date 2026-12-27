---
title: 'SparkCTF week5 · 未选择的路'
summary: '静态分析解出账号、动态调试拿到 license，再看 TracerPid 反调试怎么切出两条不同的 flag。'
category: Reverse
subcategories: ['SparkCTF2026', 'week5']
event: SparkCTF2026
tags: ['逆向', '反调试']
tools: ['IDA']
publishedAt: 2026-12-27T22:20:00+08:00
---

## 分析

先通过运行，定位主业务函数

`main`里的部分

```c
 v21 = __readfsqword(0x28u);
  puts(s: "Four Layers / Rookie License Desk");
  if ( n3 == 3 )
  {
    s1_3 = a2[1];
    s1 = a2[2];
    v3 = sub_4013CB(a1: s1_3);
  }
  else
  {
    if ( n3 != 1 )
    {
      fprintf(stream: stderr, format: "Usage: %s [account license]\n", *a2);
      return 1;
    }
    if ( (unsigned int)sub_401CE6(Account:_: "Account: ", s1: s1_1, n64: 64) == 0
      || (unsigned int)sub_401CE6(Account:_: "License: ", s1: s1_2, n64: 64) == 0 )
    {
      return 1;
    }
    s1_3 = s1_1;
    s1 = s1_2;
    v3 = sub_4013CB(a1: s1_1);
  }
  if ( v3 != 0 )
  {
    sub_40145D(a1: s1_3, s2);
    if ( strcmp(s1, s2) == 0 )
    {
      if ( (unsigned int)sub_40168E(a1: v14) != 0 )
      {
        v9 = sub_401556();
        if ( v9 >= 0 )
        {
          sub_40195B(a1: s1_3, s1, a3: v14, a4: (unsigned __int8)v9, a5: v15);
          i = dword_403155[57 * (unsigned __int8)v9];
          if ( i > 8 && i <= 0xC0 )
          {
            for ( j = 0; j < i; ++j )
              s1_4[j] = *((_BYTE *)&dword_403155[57 * (unsigned __int8)v9 + 1] + j);
            sub_401A6F(s1: s1_4, i, a3: v15, n32: 32);
            SHA256(s1: s1_4, i, a3: v16);
            if ( memcmp(s1: s1_4, s2: "R4OKv1!\n", n: 8u) == 0 )
            {
              for ( k = 0; k <= 0x1F; ++k )
              {
                if ( *((_BYTE *)v16 + k) != *((_BYTE *)&dword_403155[57 * (unsigned __int8)v9 + 49] + k) )
                  goto LABEL_24;
              }
              s1_4[i] = 0;
              puts(s);
              return 0;
            }
            else
            {
LABEL_24:
              puts(s: "Payload signature mismatch.");
              return 1;
            }
          }
          else
          {
            puts(s: "Bad package.");
            return 1;
          }
        }
        else
        {
          puts(s: "Cannot inspect process status.");
          return 1;
        }
      }
      else
      {
        puts(s: "Cannot inspect executable.");
        return 1;
      }
    }
    else
    {
      puts(s: "License rejected.");
      return 1;
    }
  }
  else
  {
    puts(s: "Unknown account.");
    return 1;
  }
```

读一个账户，读一个密码

先看账户的检验`sub_4013cb`

```c
__int64 __fastcall sub_4013CB(const char *s1)
{
  unsigned __int64 i; // [rsp+18h] [rbp-8h]

  if ( strlen(s: s1) != 12 )
    return 0;
  for ( i = 0; i <= 0xB; ++i )
  {
    if ( (unsigned __int8)sub_401396(a1: (unsigned __int8)((7 * i + 90) ^ s1[i]), a2: 3) != *(_BYTE *)(i + 4206913) )
      return 0;
  }
  return 1;
}
```

```c
__int64 __fastcall sub_401396(unsigned __int8 a1, char n3)
{
  return (a1 << n3) | (unsigned int)((int)a1 >> (8 - n3));
}
```

输入的账户数据，经异或和循环移位后与`4206913[i]`逐字节校验，即`0x403141`，密文如下

```
70 70 88 70 D8 E0 7E  57 0F 67 6E 76
```

### 解`Account`

```py
b = bytes([0x70, 0x70, 0x88, 0x70, 0xD8, 0xE0, 0x7E, 0x57, 0x0F, 0x67, 0x6E, 0x76])
def ror8(x, n):
    return ((x >> n) | (x << 5)) & 0xFF
input = bytes(ror8(b[i], 3) ^ ((7 * i + 90) & 0xFF) for i in range(12))
print(input.decode())
```

输出

```
ToyamaKasumi
```

然后，将账户数据拿进了`sub_40145D`

```c
int __fastcall sub_40145D(char *s1, char *s2)
{
  char *v2; // rax
  int v5; // [rsp+1Ch] [rbp-14h]
  unsigned int j; // [rsp+20h] [rbp-10h]
  __int64 i; // [rsp+28h] [rbp-8h]

  v5 = -2128831035;
  for ( i = 0; ; ++i )
  {
    LODWORD(v2) = (unsigned __int8)s1[i];
    if ( (_BYTE)v2 == 0 )
      break;
    v5 = 16777619 * ((unsigned __int8)s1[i] ^ v5);
  }
  for ( j = 0; j <= 3; ++j )
  {
    v5 = 1664525 * v5 + 1013904223;
    LODWORD(v2) = snprintf(
                    s: &s2[5 * j],
                    maxlen: 5u,
                    format: "%04X",
                    (unsigned __int16)word_40314D[j] ^ (unsigned __int16)(v5 ^ HIWORD(v5)));
    if ( j != 3 )
    {
      v2 = &s2[5 * j + 4];
      *v2 = 45;
    }
  }
  return (int)v2;
}
```

然后就比较输入的`License`和`s2`了，猜测这是在根据输入的账户生成对应的license

### 解`License`

直接动调抓取，断点下在call，单步过去，看`s2`是什么

```
C325-67C4-C8BA-CD0E
```

再看`v9`

```c
v9 = sub_401556();
```

```c
 v4 = __readfsqword(0x28u);
  stream = fopen(filename: "/proc/self/status", modes: "r");
  if ( stream == nullptr )
    return 0xFFFFFFFFLL;
  while ( fgets(s, n: 256, stream) != nullptr )
  {
    if ( (unsigned int)__isoc99_sscanf(a1: s, a2: "TracerPid:%u", &v1) == 1 )
    {
      fclose(stream);
      return v1 != 0;
    }
  }
  fclose(stream);
  return 0xFFFFFFFFLL;
```

是在做一个进程的判断，所以直接跑和有调试器的v9不一样

而后面，根据v9算i，i决定循环次数，v9又决定起点，所以最终的输出会不同

但是看不出来哪个正确，因为是直接输出对应的字符串

两个都跑一次

直接跑

```
flag{static_analysis_is_all_you_need}
```

调试器跑

```
flag{lic3Nse_can_be_Reee!}
```

不过这个正确答案是带调试器跑

***

## 总结

静态解account，动态拿license

然后就是去看，v9到底影响什么

***

就这样吧

