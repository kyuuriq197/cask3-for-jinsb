// Cask 3 reimplementation for jinsb's JavaScript tweak bridge.
// The original Cask 3 package is a compiled MobileSubstrate dylib. This script
// recreates the table-cell animation feature; it does not load or patch that dylib.

const STYLES = [
  null,
  { key: "opacity", values: [0, 1] },
  { key: "transform.rotation.y", values: [1.35, 0] },
  { key: "transform.scale", values: [0.55, 1.12, 0.94, 1] },
  { key: "opacity", values: [0.45, 1, 0.75, 1] },
  { key: "opacity", values: [0.8, 1] },
  { key: "transform.translation.x", values: [-18, 12, -7, 0] },
  { key: "transform.rotation.y", values: [-1.4, 0.8, 0] },
  { key: "transform.rotation.z", values: [-0.45, 0] },
  { key: "transform.scale", values: [0.35, 1] },
  { key: "transform.translation.y", values: [-42, 0] },
  { key: "transform.scale.y", values: [0.2, 1.08, 0.96, 1] },
  { key: "transform.translation.x", values: [36, 0] },
  { key: "transform.translation.x", values: [-10, 10, -7, 7, 0] },
  { key: "transform.rotation.z", values: [-0.5, 0.35, 0] },
  { key: "transform.rotation.z", values: [-0.12, 0.12, -0.08, 0.08, 0] }
];

function numberPref(key, fallback) {
  const value = pref(key);
  return typeof value === "number" ? value : fallback;
}

function animateCell(cell) {
  if (!cell) return;
  const style = Math.max(0, Math.min(15, Math.round(numberPref("style", 11))));
  if (style === 0) return;

  const spec = STYLES[style];
  const duration = Math.max(0.1, Math.min(1.25, numberPref("duration", 0.5)));
  const layer = cell.layer();
  if (!layer) return;

  try {
    // Remove only our previous animation; don't disturb animations owned by iOS.
    layer.removeAnimationForKey_("jinsb.cask3.cell");
    const animationClass = cls("CAKeyframeAnimation");
    if (!animationClass) return;
    const animation = animationClass.animationWithKeyPath_(spec.key);
    if (!animation) return;
    animation.setValues_(spec.values);
    animation.setDuration_(duration);
    animation.setCalculationMode_("linear");
    animation.setRemovedOnCompletion_(true);
    layer.addAnimation_forKey_(animation, "jinsb.cask3.cell");
  } catch (error) {
    log("Cask 3: couldn't animate a table cell:", String(error));
  }
}

// Cask 3 itself hooks this UITableView creation path. `willDisplay` distinguishes
// cells entering the visible area from cells prepared off-screen.
hook("UITableView", "_createPreparedCellForGlobalRow:withIndexPath:willDisplay:",
  (table, orig, row, indexPath, willDisplay) => {
    const cell = orig(row, indexPath, willDisplay);
    if (cell && (willDisplay || pref("animateAlways") === true)) {
      animateCell(cell);
    }
    return cell;
  }
);

onPrefs(() => {
  // Settings are read for each cell, so no respring/reload is required.
  log("Cask 3: preferences updated");
});

log("Cask 3 for jinsb loaded on", device.system, device.model);
