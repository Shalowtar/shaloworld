---
title: 第六周周报
summary: '这周主要摸安卓和小程序逆向：一个 RC5 加 native 异或的 Apk、SparkCTF 的 APK 三连、week4 的 wxapkg；结论是难点还在抗干扰和混淆。'
category: Reverse
subcategories: ['学习周报']
tags: ['逆向']
tools: ['jadx', 'IDA', 'Android 模拟器']
publishedAt: 2026-12-19T23:20:00+08:00
---

## 概述

本周随便看看这看看那了

然后主要看的安卓逆向，还有一个微信小程序逆向，复现新生赛里面的相关逆向

由于时间问题上不好解决，要应对即将到来的期末考试以及完成大作业，为了节省时间，我做的就是逆向主要逻辑，找出核心代码，然后写解密这一环交给了AI。

[一个 Apk 逆向 · Shaloworld](https://shaloworld.pages.dev/writeups/apk-reverse-rc5/)

[SparkCTF week4 · wxapkg · Shaloworld](https://shaloworld.pages.dev/writeups/sparkctf-week4-wxapkg/)

[SparkCTF · Apk · Shaloworld](https://shaloworld.pages.dev/writeups/sparkctf-apk/)

或许还看了一些其他的，不过没有写上来的价值，就先这样了

***

## 总结

之前觉得安卓逆向很难，一点都看不懂

不过现在觉得也差不多，倒着一步步跟回去

目前看来逆向难点主要就在干扰手段（如花，壳，反，平等）和混淆算法（复杂）了

所以着重点还是得在抗干扰逆向上

然后还有一些其他类型的逆向，后续也去试试

***

就这样吧
