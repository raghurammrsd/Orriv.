import type { DesignBlueprint } from "../../../lib/types";
import type {
  ImageSpec,
  SectionAssetRequirement,
} from "../../core/design-spec";

export function runImageEngine(
  blueprint: DesignBlueprint,
  mediaAssets: { key: string; kind: "image" | "video" }[] = []
): ImageSpec {
  const curated = blueprint.imagePlan.curatedUrls;
  const assets: SectionAssetRequirement[] = blueprint.sectionSequence.map(
    (sec, idx) => {
      const userMedia = mediaAssets[idx];
      const curatedUrl = curated[idx % Math.max(1, curated.length)] || null;
      const resolvedUrl = userMedia
        ? `ASSETS[${JSON.stringify(userMedia.key)}]`
        : curatedUrl;
      const sourceKind: SectionAssetRequirement["sourceKind"] = userMedia
        ? "user-uploaded"
        : curatedUrl
          ? "curated-unsplash"
          : "css-visual";

      return {
        assetId: `asset-sec-${sec.order}`,
        sectionName: sec.name,
        role: sec.order === 1 ? "hero" : "gallery",
        subject: sec.imageDirection || blueprint.imagePlan.subjects,
        aspectRatio:
          sec.order === 1 ? blueprint.imagePlan.aspectRatio : "4:3",
        objectFit: "cover",
        focalPoint: "center",
        overlayTreatment: blueprint.imagePlan.overlayTreatment,
        resolvedUrl,
        sourceKind,
        mandatory: sec.order === 1 && sourceKind !== "css-visual",
      };
    }
  );

  return {
    photographyStyle: blueprint.imagePlan.photographyStyle,
    assets,
    fallbackRule:
      "Always attach onError={(e) => { e.currentTarget.style.display = 'none'; }} or use <ImageHero>/<MediaCard> so broken images never render.",
    provenance: mediaAssets.length > 0 ? "user-selected" : "ai-derived",
  };
}
