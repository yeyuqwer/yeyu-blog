// * import from https://github.com/aifuxi/fuxiaochen/blob/master/components/ui/combobox.tsx
// * 感谢大佬🥹 https://github.com/aifuxi
'use client'

import * as React from 'react'

import { Check, ChevronDown, X } from 'reicon-react'

// 源代码来自：https://github.com/shadcn-ui/ui/issues/927#issuecomment-1788084995
// 根据自己需要做了部分修改
import { cn } from '@/lib/utils/common/shadcn'

import { Badge } from './badge'
import { Button } from './button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from './command'
import { Popover, PopoverContent, PopoverTrigger } from './popover'
import { ScrollArea } from './scroll-area'
import TagItemBadge from '../components/shared/tag-item-badge'

export interface ComboboxOption {
  value: string
  label: string
}

interface ComboboxPropsSingle {
  options: ComboboxOption[]
  emptyText?: string
  clearable?: boolean
  selectPlaceholder?: string
  searchPlaceholder?: string
  multiple?: false
  value?: string
  onValueChange?: (value: string) => void
}

interface ComboboxPropsMultiple {
  options: ComboboxOption[]
  emptyText?: string
  clearable?: boolean
  selectPlaceholder?: string
  searchPlaceholder?: string
  multiple: true
  value?: string[]
  onValueChange?: (value: string[]) => void
}

export type ComboboxProps = ComboboxPropsSingle | ComboboxPropsMultiple

export const handleSingleSelect = (
  props: ComboboxPropsSingle,
  option: ComboboxOption,
) => {
  if (props.clearable) {
    props.onValueChange?.(option.value === props.value ? '' : option.value)
  } else {
    props.onValueChange?.(option.value)
  }
}

export const handleMultipleSelect = (
  props: ComboboxPropsMultiple,
  option: ComboboxOption,
) => {
  if (props.value?.includes(option.value)) {
    if (!props.clearable && props.value.length === 1) return false
    props.onValueChange?.(props.value.filter(value => value !== option.value))
  } else {
    props.onValueChange?.([...(props.value ?? []), option.value])
  }
}

export const Combobox = React.forwardRef(
  (props: ComboboxProps, ref: React.ForwardedRef<HTMLInputElement>) => {
    const [open, setOpen] = React.useState(false)
    const [search, setSearch] = React.useState('')
    const listId = React.useId()

    const tagMap = React.useMemo(() => {
      return new Map<string, string>(
        props.options.map(el => [el.value, el.label]) ?? [],
      )
    }, [props.options])

    const filteredOptions = React.useMemo(() => {
      return props.options.filter(el =>
        el.label.toLowerCase().trim().includes(search.trim().toLowerCase()),
      )
    }, [props.options, search])

    return (
      <Popover open={open} onOpenChange={setOpen}>
        <div className="flex w-full items-center gap-1">
          <PopoverTrigger
            render={
              <Button
                role="combobox"
                variant="outline"
                aria-controls={listId}
                aria-expanded={open}
                className="inline-flex min-w-0 flex-1 justify-between whitespace-normal hover:bg-secondary/20 active:scale-100"
              />
            }
          >
            <div
              className={cn(
                'w-full text-left font-normal text-muted-foreground flex flex-row flex-wrap gap-x-2 gap-y-1',
                {
                  'line-clamp-1': !props.multiple,
                },
              )}
            >
              {/* 多选 */}
              {props.multiple &&
                props.value &&
                Boolean(props.value.length) &&
                props.value.map(el => (
                  <TagItemBadge tag={tagMap.get(el)!} key={el} />
                ))}

              {/* 单选 */}
              {!props.multiple &&
                props.value &&
                props.value !== '' &&
                props.options.find(option => option.value === props.value)
                  ?.label}

              {/* 空态 */}
              {(!props.value || props.value.length === 0) &&
                (props.selectPlaceholder ?? 'Select an option')}
            </div>
            <ChevronDown
              aria-hidden
              className={cn(
                'ml-2 size-4 shrink-0 opacity-50 transition-transform motion-reduce:transition-none',
                open && 'rotate-180',
              )}
            />
          </PopoverTrigger>
          {props.multiple && props.clearable && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="清除全部选项"
              disabled={!props.value?.length}
              onClick={() => props.onValueChange?.([])}
            >
              <X aria-hidden className="size-4" />
            </Button>
          )}
        </div>
        <PopoverContent align="start" className="p-0">
          <Command shouldFilter={false}>
            <CommandInput
              ref={ref}
              value={search}
              onValueChange={e => {
                setSearch(e)
              }}
              placeholder={props.searchPlaceholder ?? '请输入要搜索的内容'}
            />
            <CommandEmpty>{props.emptyText ?? 'No results found'}</CommandEmpty>
            <CommandList id={listId}>
              <CommandGroup>
                <ScrollArea>
                  <div className="max-h-60">
                    {filteredOptions.map(option => (
                      <CommandItem
                        key={option.value}
                        value={option.value.toLowerCase().trim()}
                        onSelect={selectedValue => {
                          const option = props.options.find(
                            option =>
                              option.value.toLowerCase().trim() === selectedValue,
                          )

                          if (!option) return null

                          if (props.multiple) {
                            handleMultipleSelect(props, option)
                          } else {
                            handleSingleSelect(props, option)

                            setOpen(false)
                          }
                        }}
                      >
                        <Check
                          aria-hidden
                          className={cn(
                            'mr-2 text-base opacity-0',
                            !props.multiple &&
                              props.value === option.value &&
                              'opacity-100',
                            props.multiple &&
                              props.value?.includes(option.value) &&
                              'opacity-100',
                          )}
                        />
                        {option.label}
                      </CommandItem>
                    ))}
                  </div>
                </ScrollArea>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    )
  },
)

Combobox.displayName = 'Combobox'
