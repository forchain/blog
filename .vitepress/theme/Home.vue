<script setup lang="ts">
import { data as posts } from './posts.data'
</script>

<template>
  <div class="journal">
    <header>
      <div>
        <p class="byline">一匹老码的实战笔记</p>
        <h1>问题终结者</h1>
        <p class="lead">有些教程，看着挺简单，照着做就是跑不通。<br>我把卡在哪儿、最后怎么跑通的，都记下来。</p>
        <div class="actions">
          <a href="#notes">读实战记录 ↓</a>
          <a href="/about">为什么写这个博客？</a>
        </div>
      </div>
      <div class="drawing" aria-hidden="true">
        <img src="/mark.svg" alt="">
      </div>
    </header>
    <section id="notes">
      <h2>实战记录</h2>
      <a v-for="post in posts" :key="post.url" :href="post.url" class="entry">
        <time :datetime="post.date">{{ post.date }}</time>
        <div>
          <h3>{{ post.title }}</h3>
          <p v-if="post.summary">{{ post.summary }}</p>
        </div>
        <span aria-hidden="true">↗</span>
      </a>
    </section>
    <aside>
      <h2>这些文章是怎么写出来的？</h2>
      <p>我在工作和生活里碰到问题，和 Agent 一起试，边试边记。涉及工作数据，就换一套测试数据重新跑。你能看到当时敲的命令、遇到的报错，还有最后拿什么确认它跑通了。</p>
      <a href="/about">读读创刊记 →</a>
    </aside>
  </div>
</template>
