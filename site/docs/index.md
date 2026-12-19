---
title: Docs
---

<script setup>
import { onMounted } from "vue";
import { useRouter } from "vitepress";
const router = useRouter();
onMounted(() => router.go("/docs/getting-started"));
</script>

# Docs

Start with [Getting started](/docs/getting-started).
