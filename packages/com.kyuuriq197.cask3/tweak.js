const VERSION = "1.0.2";
const STYLES = [
  null,
  { key: "opacity", values: [0, 1] },
  { key: "transform.rotation.y", values: [1.35, 0] },
  { key: "transform.scale", values: [0.55, 1.12, 0.94, 1] },
  { key: "opacity", values: [0.45, 1, 0.75, 1] },
  { key: "opacity", values: [0.8, 1] },
  { key: "transform.translation.x", values: [-28, 14, -7, 0] },
  { key: "transform.rotation.y", values: [-1.4, 0.8, 0] },
  { key: "transform.rotation.z", values: [-0.45, 0] },
  { key: "transform.scale", values: [0.35, 1] },
  { key: "transform.translation.y", values: [-55, 0] },
  { key: "transform.scale.y", values: [0.15, 1.12, 0.96, 1] },
  { key: "transform.translation.x", values: [48, 0] },
  { key: "transform.translation.x", values: [-14, 14, -8, 8, 0] },
  { key: "transform.rotation.z", values: [-0.5, 0.35, 0] },
  { key: "transform.rotation.z", values: [-0.15, 0.15, -0.09, 0.09, 0] }
];

const animatedAt = new WeakMap();

function numPref(key, fallback) {
  try {
    const v = pref(key);
    return typeof v === "number" ? v : fallback;
  } catch (_) {
    return fallback;
  }
}

function shouldAnimateCell(cell, duration) {
  const now = Date.now();
  const last = animatedAt.get(cell) || 0;
  if (now - last < Math.max(220, duration * 700)) {
    return false;
  }
  animatedAt.set(cell, now);
  return true;
}

function animateCell(cell) {
  if (!cell) return;
  const style = Math.max(0, Math.min(15, Math.round(numPref("style", 11))));
  if (style === 0) return;

  const duration = Math.max(0.15, Math.min(1.25, numPref("duration", 0.45)));
  if (!shouldAnimateCell(cell, duration)) return;

  const spec = STYLES[style];

  try {
    const layer = cell.layer();
    if (layer && spec) {
      const animCls = cls("CAKeyframeAnimation");
      if (animCls) {
        layer.removeAnimationForKey_("jinsb.cask3.anim");
        const anim = animCls.animationWithKeyPath_(spec.key);
        if (anim) {
          anim.setValues_(spec.values);
          anim.setDuration_(duration);
          anim.setRemovedOnCompletion_(true);
          layer.addAnimation_forKey_(anim, "jinsb.cask3.anim");
        }
      }
    }
  } catch (e) {
    log("Cask 3 CA error:", String(e));
  }

  try {
    const UIView = cls("UIView");
    if (UIView && typeof cell.setAlpha_ === "function") {
      cell.setAlpha_(0.2);
      UIView.animateWithDuration_animations_(duration, () => {
        cell.setAlpha_(1.0);
      });
    }
  } catch (e) {
    log("Cask 3 UIView error:", String(e));
  }
}

function tryHook(className, sel, fn) {
  try {
    hook(className, sel, fn);
    log("Cask 3 hooked", className + "." + sel);
  } catch (e) {
    log("Cask 3 skip hook", className + "." + sel, String(e));
  }
}

tryHook("UITableView", "tableView:willDisplayCell:forRowAtIndexPath:", (tv, orig, tableView, cell, indexPath) => {
  const res = orig(tableView, cell, indexPath);
  if (cell) {
    animateCell(cell);
  }
  return res;
});

tryHook("UITableView", "_createPreparedCellForGlobalRow:withIndexPath:willDisplay:", (tv, orig, row, indexPath, willDisplay) => {
  const cell = orig(row, indexPath, willDisplay);
  if (cell && (willDisplay || numPref("animateAlways", 0) === 1)) {
    animateCell(cell);
  }
  return cell;
});

tryHook("UITableViewCell", "didMoveToWindow", (cell, orig) => {
  const res = orig();
  if (cell && cell.window() && numPref("animateAlways", 0) === 1) {
    animateCell(cell);
  }
  return res;
});

// Экспериментальные хуки для рабочего стола / папок (если jinsb инжектится в SpringBoard).
tryHook("SBIconListView", "layoutIconsNow", (listView, orig) => {
  const res = orig();
  try {
    const icons = listView && typeof listView.icons === "function" ? listView.icons() : null;
    if (icons && typeof icons.count === "function") {
      const count = icons.count();
      for (let i = 0; i < count; i++) {
        const icon = icons.objectAtIndex_(i);
        const view = icon && typeof listView.iconViewForIcon_ === "function" ? listView.iconViewForIcon_(icon) : null;
        if (view) animateCell(view);
      }
    }
  } catch (e) {
    log("Cask 3 SBIconListView error:", String(e));
  }
  return res;
});

tryHook("SBFolderView", "setCurrentPageIndex:animated:", (folderView, orig, idx, animated) => {
  const res = orig(idx, animated);
  if (folderView) animateCell(folderView);
  return res;
});

log("Cask 3 v" + VERSION + " loaded");
