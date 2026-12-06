---
title: '一些花指令的学习'
summary: '自己攒的五个花指令小样：跳回自己的死循环、push/retn 伪调用、夹在条件跳转里的脏字节、jmp rax 藏起来的循环、以及状态机平坦化，逐个在 IDA 里还原。'
category: Reverse
subcategories: ['其他']
tags: ['逆向', '花指令', 'IDA']
tools: ['IDA']
publishedAt: 2026-12-06T10:30:00+08:00
---

我想学习花指令相关的问题，但是找不到合适的题，找到的题太复杂了，一点都看不明白，所以让豆包写了几个，便于我学习

***

#### 一、跳转

程序逻辑很简单，输入，校验，反馈

通过字符串定位到main

然后看校验函数

但是校验函数没能反编译出来，甚至连控制流都没有

```asm
.text:00000000004011D6                                   ; ---------------------------------------------------------------------------
.text:00000000004011D6
.text:00000000004011D6                                   public check
.text:00000000004011D6                                   check:                                  ; CODE XREF: main+75↓p
.text:00000000004011D6                                   ; __unwind {
.text:00000000004011D6 F3 0F 1E FA                       endbr64
.text:00000000004011DA 55                                push    rbp
.text:00000000004011DB 48 89 E5                          mov     rbp, rsp
.text:00000000004011DE 48 83 EC 20                       sub     rsp, 20h
.text:00000000004011E2 48 89 7D E8                       mov     [rbp-18h], rdi
.text:00000000004011E6 31 C0                             xor     eax, eax
.text:00000000004011E8 85 C0                             test    eax, eax
.text:00000000004011EA 74 02                             jz      short loc_4011EE
.text:00000000004011EA
.text:00000000004011EC
.text:00000000004011EC                                   loc_4011EC:                             ; CODE XREF: .text:loc_4011EC↑j
.text:00000000004011EC EB FF                             jmp     short near ptr loc_4011EC+1
.text:00000000004011EC
.text:00000000004011EE                                   ; ---------------------------------------------------------------------------
.text:00000000004011EE
.text:00000000004011EE                                   loc_4011EE:                             ; CODE XREF: .text:00000000004011EA↑j
.text:00000000004011EE 48 8B 45 E8                       mov     rax, [rbp-18h]
.text:00000000004011F2 48 89 C7                          mov     rdi, rax
.text:00000000004011F5 E8 A6 FE FF FF                    call    _strlen
.text:00000000004011F5
.text:00000000004011FA 48 83 F8 18                       cmp     rax, 18h
.text:00000000004011FE 74 07                             jz      short loc_401207
.text:00000000004011FE
.text:0000000000401200 B8 00 00 00 00                    mov     eax, 0
.text:0000000000401205 EB 51                             jmp     short locret_401258
.text:0000000000401205
.text:0000000000401207                                   ; ---------------------------------------------------------------------------
.text:0000000000401207
.text:0000000000401207                                   loc_401207:                             ; CODE XREF: .text:00000000004011FE↑j
.text:0000000000401207 31 C9                             xor     ecx, ecx
.text:0000000000401209 83 F9 01                          cmp     ecx, 1
.text:000000000040120C 75 02                             jnz     short loc_401210
.text:000000000040120C
.text:000000000040120E
.text:000000000040120E                                   loc_40120E:                             ; CODE XREF: .text:loc_40120E↑j
.text:000000000040120E EB FF                             jmp     short near ptr loc_40120E+1
.text:000000000040120E
.text:0000000000401210                                   ; ---------------------------------------------------------------------------
.text:0000000000401210
.text:0000000000401210                                   loc_401210:                             ; CODE XREF: .text:000000000040120C↑j
.text:0000000000401210 C7 45 FC 00 00 00 00              mov     dword ptr [rbp-4], 0
.text:0000000000401217 EB 34                             jmp     short loc_40124D
.text:0000000000401217
.text:0000000000401219                                   ; ---------------------------------------------------------------------------
.text:0000000000401219
.text:0000000000401219                                   loc_401219:                             ; CODE XREF: .text:0000000000401251↓j
.text:0000000000401219 8B 45 FC                          mov     eax, [rbp-4]
.text:000000000040121C 48 63 D0                          movsxd  rdx, eax
.text:000000000040121F 48 8B 45 E8                       mov     rax, [rbp-18h]
.text:0000000000401223 48 01 D0                          add     rax, rdx
.text:0000000000401226 0F B6 00                          movzx   eax, byte ptr [rax]
.text:0000000000401229 83 F0 5A                          xor     eax, 5Ah
.text:000000000040122C 89 C1                             mov     ecx, eax
.text:000000000040122E 8B 45 FC                          mov     eax, [rbp-4]
.text:0000000000401231 48 98                             cdqe
.text:0000000000401233 48 8D 15 D6 0D 00 00              lea     rdx, enc
.text:000000000040123A 0F B6 04 10                       movzx   eax, byte ptr [rax+rdx]
.text:000000000040123E 38 C1                             cmp     cl, al
.text:0000000000401240 74 07                             jz      short loc_401249
.text:0000000000401240
.text:0000000000401242 B8 00 00 00 00                    mov     eax, 0
.text:0000000000401247 EB 0F                             jmp     short locret_401258
.text:0000000000401247
.text:0000000000401249                                   ; ---------------------------------------------------------------------------
.text:0000000000401249
.text:0000000000401249                                   loc_401249:                             ; CODE XREF: .text:0000000000401240↑j
.text:0000000000401249 83 45 FC 01                       add     dword ptr [rbp-4], 1
.text:0000000000401249
.text:000000000040124D
.text:000000000040124D                                   loc_40124D:                             ; CODE XREF: .text:0000000000401217↑j
.text:000000000040124D 83 7D FC 17                       cmp     dword ptr [rbp-4], 17h
.text:0000000000401251 7E C6                             jle     short loc_401219
.text:0000000000401251
.text:0000000000401253 B8 01 00 00 00                    mov     eax, 1
.text:0000000000401253
.text:0000000000401258
.text:0000000000401258                                   locret_401258:                          ; CODE XREF: .text:0000000000401205↑j
.text:0000000000401258                                                                           ; .text:0000000000401247↑j
.text:0000000000401258 C9                                leave
.text:0000000000401259 C3                                retn
.text:0000000000401259                                   ; } // starts at 4011D6
.text:0000000000401259
```

上面就是check的汇编，可以看到，由于两个jmp跳回自己，导致jmp无限循环，ida分析时，对条件分支会分别走两路，但其不能判断是否恒跳转，则在走另一条不可能执行的分支时，困入了jmp循环

那么，只需要将两个无用的jmp跳转nop掉，再重建函数，就能恢复正常

```c
_int64 __fastcall check(const char *s)
{
  int i; // [rsp+1Ch] [rbp-4h]

  if ( strlen(s) != 24 )
    return 0;
  for ( i = 0; i <= 23; ++i )
  {
    if ( (s[i] ^ 0x5A) != enc[i] )
      return 0;
  }
  return 1;
}
```

现在，check函数就恢复了正常

算法很简单，解密

```c
#include <stdio.h>

static const unsigned char enc[24] = {
    0x3C, 0x36, 0x3B, 0x3D, 0x21, 0x30, 0x2F, 0x34,
    0x11, 0x05, 0x39, 0x6A, 0x3E, 0x3F, 0x05, 0x6B,
    0x29, 0x05, 0x3C, 0x2F, 0x34, 0x7B, 0x7B, 0x27
};

int main(void) {
    for (int i = 0; i < 24; i++)
        putchar(enc[i] ^ 0x5A);
    putchar('\n');
    return 0;
}
```

输出

```
flag{junK_c0de_1s_fun!!}
```

***

#### 二 、伪调用

此题没写好，反编译看伪代码很轻松，主要来看这种花指令类型，虽然能直接看伪代码，但其依旧让ida的汇编分析异常

```asm
.text:00000000004012BD 048 BA D6 11 40 00                mov     edx, offset verify
.text:00000000004012C2 048 48 8D 45 C0                   lea     rax, [rbp+s]
.text:00000000004012C6 048 48 89 C7                      mov     rdi, rax
.text:00000000004012C9 048 52                            push    rdx
.text:00000000004012CA 050 C3                            retn
.text:00000000004012CA
.text:00000000004012CB                                   ; ---------------------------------------------------------------------------
.text:00000000004012CB 048 B8 00 00 00 00                mov     eax, 0
.text:00000000004012CB
.text:00000000004012D0
.text:00000000004012D0                                   locret_4012D0:                          ; CODE XREF: main+3D↑j
.text:00000000004012D0 048 C9                            leave
.text:00000000004012D1 000 C3                            retn
.text:00000000004012D1                                   ; } // starts at 401268
.text:00000000004012D1
.text:00000000004012D1                                   main endp ; sp-analysis failed
.text:00000000004012D1
.text:00000000004012D1                                   _text ends
.text:00000000004012D1
```

可以看到，ida对main的分析报错，而这里的花指令就是

```
push rdx
retn
```

rdx存的是verify的地址，所以，这里的实际作用是jmp verify

由于提前rte，sp不对，所以ida报错

校验函数

```c
void __fastcall __noreturn verify(char *s)
{
  const char *Correct_; // rax
  int i; // [rsp+18h] [rbp-8h]
  _BOOL4 v4; // [rsp+1Ch] [rbp-4h]

  v4 = strlen(s) == 19;
  for ( i = 0; v4 && i <= 18; ++i )
  {
    if ( ((unsigned __int8)s[i] ^ 0x6B) != enc[i] )
      v4 = false;
  }
  if ( v4 )
    Correct_ = "Correct!";
  else
    Correct_ = "Wrong!";
  puts(s: Correct_);
  exit(status: 0);
}
```

解密

```c
#include <stdio.h>

int main(void)
{
    unsigned char enc[] = {
        0x0d, 0x07, 0x0a, 0x0c, 0x10, 0x0d, 0x0a, 0x00,
        0x0e, 0x34, 0x08, 0x5f, 0x07, 0x07, 0x34, 0x19,
        0x58, 0x1f, 0x16
    };

    for (int i = 0; i < (int)sizeof(enc); i++)
        putchar(enc[i] ^ 0x6b);
    putchar('\n');

    return 0;
}
```

输出

```
flag{fake_c4ll_r3t}
```

***

#### 三、脏字节

这个脏字洁被ida识别出来了，反编译很正常，反汇编有脏字节成分，但没有影响到什么

```asm
.text:000000000040120F 068 31 C0                         xor     eax, eax
.text:0000000000401211 068 74 08                         jz      short loc_40121B
.text:0000000000401211
.text:0000000000401213 068 90                            nop
.text:0000000000401214 068 90                            nop
.text:0000000000401215 068 90                            nop
.text:0000000000401216 068 90                            nop
.text:0000000000401217 068 90                            nop
.text:0000000000401218 068 90                            nop
.text:0000000000401219 068 90                            nop
.text:000000000040121A 068 90                            nop
.text:000000000040121A
.text:000000000040121B
.text:000000000040121B                                   loc_40121B:                             ; CODE XREF: main+5B↑j
.text:000000000040121B 068 53                            push    rbx
.text:000000000040121C 070 5B                            pop     rbx
.text:000000000040121D 068 83 C0 00                      add     eax, 0
.text:0000000000401220 068 39 C0                         cmp     eax, eax
.text:0000000000401222 068 75 00                         jnz     short $+2
.text:0000000000401222
.text:0000000000401224
```

不过这个题的反编译是正常的，就跳过了

***

#### 四、隐藏代码

main的反编译

```c
  printf(format: "input flag: ");
  if ( fgets(s, n: 64, stream: stdin) == nullptr )
    return 1;
  s[strcspn(s, reject: "\n")] = 0;
  v6 = strlen(s) == 23;
  v5 = 0;
  JUMPOUT(0x401244);
  return 1;
}
```

可以看到，花指令其效果了，所以看汇编

```asm
.text:0000000000401252                                   loc_401252:                             ; CODE XREF: main+96↑j
.text:0000000000401252 068 8B 45 F8                      mov     eax, [rbp+var_8]
.text:0000000000401255 068 48 98                         cdqe
.text:0000000000401257 068 0F B6 44 05 B0                movzx   eax, [rbp+rax+s]
.text:000000000040125C 068 83 F0 4D                      xor     eax, 4Dh
.text:000000000040125F 068 89 C2                         mov     edx, eax
.text:0000000000401261 068 8B 45 F8                      mov     eax, [rbp+var_8]
.text:0000000000401264 068 48 98                         cdqe
.text:0000000000401266 068 0F B6 80 10 20 40 00          movzx   eax, ds:enc[rax]
.text:000000000040126D 068 38 C2                         cmp     dl, al
.text:000000000040126F 068 74 07                         jz      short loc_401278
......
```

汇编里面是能看到后续的代码的，但是反编译却jumpout

观察到这一段

```asm
.text:0000000000401250                                   loc_401250:                             ; CODE XREF: main+8C↑j
.text:0000000000401250                                                                           ; main+CA↓j
.text:0000000000401250                                                                           ; main+D0↓j
.text:0000000000401250 068 FF E0                         jmp     rax
```

这里jmp rax，但是ida不知道rax是什么

```asm
.text:000000000040122E 068 48 C7 45 A0 44 12 40 00       mov     [rbp+var_60], offset loc_401244
.text:0000000000401236 068 48 C7 45 A8 88 12 40 00       mov     [rbp+var_58], offset loc_401288
.text:000000000040123E 068 48 8B 45 A0                   mov     rax, [rbp+var_60]
```

可以看出，rax里面放的是401244的地址，所以，修改一下

```
 jmp     short loc_401244  
```

再反编译

```c
 printf(format: "input flag: ");
  if ( fgets(s, n: 64, stream: stdin) == nullptr )
    return 1;
  s[strcspn(s, reject: "\n")] = 0;
  v6 = strlen(s) == 23;
  for ( i = 0; ; ++i )
  {
    while ( i > 22 )
      ;
    if ( ((unsigned __int8)s[i] ^ 0x4D) != enc[i] )
      v6 = false;
  }
  return 1;
}
```

但是还是有一部分没有了，对比控制流和汇编

控制流

![屏幕截图 2026-12-06 223301](/images/junk-code-notes-01.png)

汇编

![屏幕截图 2026-12-06 223412](/images/junk-code-notes-02.png)

可以看到，后面的correct等都没有出来

而问题就出在两个jmp上，直接跳过了判断那里，将两个jmp都nop掉，然后重新反编译，得到

```c
  printf(format: "input flag: ");
  if ( fgets(s, n: 64, stream: stdin) == nullptr )
    return 1;
  s[strcspn(s, reject: "\n")] = 0;
  v7 = strlen(s) == 23;
  v6 = 0;
  if ( (s[0] ^ 0x4D) != enc[0] )
    v7 = false;
  ++v6;
  if ( v7 )
    Correct_ = "Correct!";
  else
    Correct_ = "Wrong!";
  puts(s: Correct_);
  return 0;
}
```

现在就能看到正常的反编译了

再看控制流，被隐藏的部分也正常了

![屏幕截图 2026-12-06 224216](/images/junk-code-notes-03.png)

但是，比较只比了一个，说明还没改对，不能直接nop，而是要还原循环，先将nop撤销，重新分析

```asm
.text:0000000000401252 068 8B 45 F8                      mov     eax, [rbp+var_8]
.text:0000000000401255 068 48 98                         cdqe
.text:0000000000401257 068 0F B6 44 05 B0                 movzx   eax, [rbp+rax+s]
.text:000000000040125C 068 83 F0 4D                      xor     eax, 4Dh
.text:000000000040125F 068 89 C2                         mov     edx, eax
.text:0000000000401261 068 8B 45 F8                      mov     eax, [rbp+var_8]
.text:0000000000401264 068 48 98                         cdqe
.text:0000000000401266 068 0F B6 80 10 20 40 00          movzx   eax, ds:enc[rax]
.text:000000000040126D 068 38 C2                         cmp     dl, al
```

这里就是逐字节比对

```
 add     [rbp+var_8], 1
```

看这一个，猜测其为i++

那么，jz跳转过去应该要回到比较点，进行下一个比较

所以将jmp的目标改到比较点，但是反编译没有i的边界，再往前看

有一个与i的比较

```
    cmp     dword ptr [rbp-8], 16h
   jle     short loc_401252
   jmp     short loc_401282
```

因此要跳转到比较点，再改

而下面那个jmp，就是循环终止的跳转，但跳转过去

```
mov     rax, [rbp+var_58]
jmp     short loc_401250
```

由跳到401244了，所以要改，让它终止循环，将它nop掉

最终得到

```c
  printf(format: "input flag: ");
  if ( fgets(s, n: 64, stream: stdin) == nullptr )
    return 1;
  s[strcspn(s, reject: "\n")] = 0;
  v7 = strlen(s) == 23;
  for ( i = 0; i <= 22; ++i )
  {
    if ( ((unsigned __int8)s[i] ^ 0x4D) != enc[i] )
      v7 = false;
  }
  if ( v7 )
    Correct_ = "Correct!";
  else
    Correct_ = "Wrong!";
  puts(s: Correct_);
  return 0;
}
```

解密

```c
#include <stdio.h>

int main(void)
{
    unsigned char enc[] = {
        0x2b, 0x21, 0x2c, 0x2a, 0x36, 0x29, 0x79, 0x39,
        0x2c, 0x12, 0x3e, 0x28, 0x2e, 0x39, 0x7c, 0x7d,
        0x23, 0x12, 0x2e, 0x7d, 0x29, 0x28, 0x30
    };

    for (int i = 0; i < (int)sizeof(enc); i++)
        putchar(enc[i] ^ 0x4D);
    putchar('\n');

    return 0;
}
```

输出

```
flag{d4ta_sect10n_c0de}
```

***

#### 五、平坦化

控制流视图非常复杂（相对）

![屏幕截图 2026-12-06 224531](/images/junk-code-notes-04.png)

反编译看看

```
printf(format: "input flag: ");
  if ( fgets(s, n: 64, stream: stdin) == nullptr )
    return 1;
  s[strcspn(s, reject: "\n")] = 0;
  n4660 = 4660;
  n18 = 0;
  v6 = true;
  while ( 1 )
  {
    while ( 1 )
    {
      while ( 1 )
      {
        while ( n4660 == 4660 )
        {
          n18 = 0;
          v6 = strlen(s) == 19;
          n4660 = 22136;
        }
        if ( n4660 != 22136 )
          break;
        if ( n18 <= 18 )
          n4660 = 4369;
        else
          n4660 = 43690;
      }
      if ( n4660 != 4369 )
        break;
      if ( ((unsigned __int8)s[n18] ^ 0x1F) != enc[n18] )
        v6 = false;
      ++n18;
      n4660 = 22136;
    }
    if ( n4660 != 43690 )
      break;
    n4660 = 57005;
  }
  if ( v6 )
    Correct_ = "Correct!";
  else
    Correct_ = "Wrong!";
  puts(s: Correct_);
  return 0;
}
```

额，这个平坦化也没写好。。。

解密

```c
unsigned char enc[] = {
    0x79, 0x73, 0x7e, 0x78, 0x64, 0x6c, 0x6b, 0x2b,
    0x6b, 0x7a, 0x40, 0x72, 0x2b, 0x7c, 0x77, 0x2e,
    0x71, 0x7a, 0x62
};
for (int i = 0; i < 19; i++) ;
putchar(enc[i] ^ 0x1F);

```

输出

```
flag{st4te_m4ch1ne}
```

总结

以上看的花指令有

跳转错位，跳进立即数，脏字洁，伪调用，间接跳转，栈不平衡等

后续会找相应的题进行训练，这个就当了解一下花指令了

***

就这样吧



