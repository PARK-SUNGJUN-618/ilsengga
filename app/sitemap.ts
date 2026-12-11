import type { MetadataRoute } from "next";
import { appsContentUpdatedAt } from "@/data/apps";
import { contentUpdatedAt } from "@/data/japan-life-checklist";
import { contentUpdatedAt as travelContentUpdatedAt } from "@/data/japan-travel-checklist";
import { sushiItems } from "@/data/sushi";
import { SITE_URL } from "@/lib/site";
import { developerEnabled, updatedAt } from "@/data/developer/tools";
import { components } from "@/data/developer/compose-components";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
    },

    // 일본 생활 시작 체크리스트
    {
      url: `${SITE_URL}/checklist/japan-life`,
      lastModified: contentUpdatedAt,
    },

    // 일본 여행 준비 체크리스트
    {
      url: `${SITE_URL}/checklist/japan-travel`,
      lastModified: travelContentUpdatedAt,
    },

    // 일본 필수 앱
    {
      url: `${SITE_URL}/apps`,
      lastModified: appsContentUpdatedAt,
    },

    // 돈 / 직장
    {
      url: `${SITE_URL}/tools/salary`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/tools/living-cost`,
      lastModified: new Date(),
    },
    {
      url: `${SITE_URL}/tools/job-change`,
      lastModified: new Date(),
    },

    // 메뉴 도감
    {
      url: `${SITE_URL}/food`,
      lastModified: new Date(),
    },

    {
      url: `${SITE_URL}/food/sushi`,
      lastModified: new Date(),
    },
  ];

  const sushiPages: MetadataRoute.Sitemap = sushiItems.map((item) => ({
    url: `${SITE_URL}/food/sushi/${item.slug}`,
    lastModified: new Date(),
  }));

  const developerPages = developerEnabled ? [
    { url: SITE_URL + "/developer", lastModified: updatedAt },
    { url: SITE_URL + "/developer/compose", lastModified: updatedAt },
    ...components.map(item => ({
      url: SITE_URL + "/developer/compose/" + item.slug,
      lastModified: item.updatedAt,
    })),
  ] : [];
  return [...staticPages, ...sushiPages, ...developerPages];
}
