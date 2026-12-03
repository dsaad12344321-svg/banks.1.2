"use client";

import Image from "next/image";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  PosterBank,
  PosterSettings,
  PosterTheme,
  PosterSize,
  POSTER_THEMES,
  POSTER_SIZES,
  getReturnTypeLabel,
  getPeriodLabel,
} from "@/lib/deposits-poster";

interface DepositSelectionProps {
  banks: PosterBank[];

  settings: PosterSettings;

  updateDate: (date: string) => void;

  updateDeposit: (
    depositId: string,
    selected: boolean
  ) => void;

  updatePracticalExample: (
    enabled: boolean
  ) => void;

  sendToSocialDashboard: () => void;

  updateTheme: (
    theme: PosterTheme
  ) => void;

  updateSize: (
    size: PosterSize
  ) => void;

  downloadPoster: () => void;

  copyCaption: () => void;

  resetSettings: () => void;
}

export default function DepositSelection({
  banks,
  settings,
  updateDate,
  updateDeposit,
  updatePracticalExample,
  updateTheme,
  updateSize,
  downloadPoster,
  copyCaption,
  sendToSocialDashboard,
  resetSettings,
}: DepositSelectionProps) {
  return (
    <Card className="p-6">
      <div className="space-y-6">

        {/* ===========================
            Date
        =========================== */}

        <div>
          <Label className="mb-2 block">
            تاريخ المنشور
          </Label>

          <Input
            type="date"
            value={settings.issueDate}
            onChange={(e) =>
              updateDate(e.target.value)
            }
          />
        </div>

        {/* ===========================
            Practical Example
        =========================== */}

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/40">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4"
            checked={
              settings.showPracticalExample
            }
            onChange={(e) =>
              updatePracticalExample(
                e.target.checked
              )
            }
          />

          <div>
            <div className="font-semibold">
              إظهار مثال عملي
            </div>

            <p className="mt-1 text-xs text-muted-foreground">
              إضافة مثال محسوب على مبلغ
              100,000 جنيه إلى نص المنشور.
            </p>
          </div>
        </label>

        {/* ===========================
            Deposits
        =========================== */}

        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <Label className="block text-base font-bold">
              الودائع المتاحة
            </Label>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              تم اختيار {banks.reduce((total, bank) => total + bank.deposits.filter(deposit => deposit.enabled).length, 0)} ودائع
            </span>
          </div>

          <div className="space-y-4">
            {banks.map((bank) => (
              <Card
                key={bank.id}
                className="p-4"
              >
                <div className="mb-4 flex items-center gap-3">
                  <Image
                    src={bank.logo}
                    alt={bank.name}
                    width={42}
                    height={42}
                  />

                  <div>
                    <h3 className="font-bold">
                      {bank.name}
                    </h3>

                    <p className="text-xs text-muted-foreground">
                      {bank.deposits.length} وديعة
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {bank.deposits.map(
                    (deposit) => (
                      <label
                        key={deposit.id}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors hover:bg-muted/40"
                      >
                        <input
                          type="checkbox"
                          className="mt-1 h-4 w-4"
                          checked={
                            deposit.enabled
                          }
                          onChange={(e) =>
                            updateDeposit(
                              deposit.id,
                              e.target.checked
                            )
                          }
                        />

                        <div className="flex-1">
                          <div className="font-semibold">
                            {deposit.name}
                          </div>

                          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span>
                              💰{" "}
                              {
                                deposit.interestRate
                              }
                              %
                            </span>

                            <span>
                              📈{" "}
                              {getReturnTypeLabel(
                                deposit.returnType
                              )}
                            </span>

                            <span>
                              💳{" "}
                              {getPeriodLabel(
                                deposit.type
                              )}
                            </span>

                            <span>
                              ⏳{" "}
                              {deposit.duration} شهر
                            </span>
                          </div>
                        </div>
                      </label>
                    )
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* ===========================
            Theme
        =========================== */}

        <div>
          <Label className="mb-3 block">
            لون التصميم
          </Label>

          <div className="grid grid-cols-3 gap-2">
            {(
              Object.keys(
                POSTER_THEMES
              ) as PosterTheme[]
            ).map((theme) => (
              <Button
                key={theme}
                type="button"
                variant={
                  settings.theme === theme
                    ? "default"
                    : "outline"
                }
                onClick={() =>
                  updateTheme(theme)
                }
              >
                {POSTER_THEMES[theme].name}
              </Button>
            ))}
          </div>
        </div>

        {/* ===========================
            Size
        =========================== */}

        <div>
          <Label className="mb-3 block">
            مقاس الصورة
          </Label>

          <div className="grid grid-cols-2 gap-2">
            {(
              Object.keys(
                POSTER_SIZES
              ) as PosterSize[]
            ).map((size) => (
              <Button
                key={size}
                type="button"
                variant={
                  settings.size === size
                    ? "default"
                    : "outline"
                }
                onClick={() =>
                  updateSize(size)
                }
              >
                {POSTER_SIZES[size].label}
              </Button>
            ))}
          </div>
        </div>

        {/* ===========================
            Actions
        =========================== */}

        <div className="space-y-2 pt-4">
          <Button
            className="w-full"
            onClick={downloadPoster}
          >
            تحميل الصورة
          </Button>

          <Button
            variant="outline"
            className="w-full"
            onClick={copyCaption}
          >
            نسخ النص
          </Button>

          <Button
            variant="outline"
            className="w-full"
            onClick={sendToSocialDashboard}
          >
            إرسال إلى Social Dashboard
          </Button>

          <Button
            variant="secondary"
            className="w-full"
            onClick={resetSettings}
          >
            إعادة ضبط
          </Button>
        </div>

      </div>
    </Card>
  );
}