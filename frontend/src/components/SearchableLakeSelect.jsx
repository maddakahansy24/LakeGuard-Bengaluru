import { ChevronDown, MapPin, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BENGALURU_LAKES, OTHER_LAKE_OPTION } from '../constants/lakeguard'

export default function SearchableLakeSelect({
  buttonId = 'lake-select-trigger',
  selectedOption,
  customLakeName,
  onSelectOption,
  onCustomLakeChange,
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const searchInputRef = useRef(null)

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
        setSearchTerm('')
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 0)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [isOpen])

  const filteredLakes = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    if (!query) return BENGALURU_LAKES
    return BENGALURU_LAKES.filter((lake) => lake.toLowerCase().includes(query))
  }, [searchTerm])

  const allOptions = useMemo(
    () => [...filteredLakes, OTHER_LAKE_OPTION],
    [filteredLakes]
  )

  const handleClose = (restoreFocus = false) => {
    setIsOpen(false)
    setSearchTerm('')
    if (restoreFocus) {
      triggerRef.current?.focus()
    }
  }

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev
      if (next) {
        const selectedIdx = allOptions.indexOf(selectedOption)
        setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0)
      } else {
        setSearchTerm('')
      }
      return next
    })
  }

  const handleChoose = (option) => {
    onSelectOption(option)
    handleClose(true)
  }

  const handleKeyDown = (event) => {
    if (!isOpen) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        setIsOpen(true)
        const selectedIdx = allOptions.indexOf(selectedOption)
        setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0)
      }
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      handleClose(true)
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % allOptions.length)
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => (prev - 1 + allOptions.length) % allOptions.length)
      return
    }

    if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
      return
    }

    if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(allOptions.length - 1)
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      const chosen = allOptions[activeIndex]
      if (chosen) {
        handleChoose(chosen)
      }
    }
  }

  return (
    <div ref={containerRef} onKeyDown={handleKeyDown} className="space-y-2">
      <div className="relative">
        <button
          ref={triggerRef}
          id={buttonId}
          type="button"
          disabled={disabled}
          onClick={handleToggle}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          className="flex w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 py-2.5 text-left text-sm text-slate-900 shadow-2xs transition hover:border-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:cursor-not-allowed disabled:bg-slate-100"
        >
          <span className={selectedOption ? 'text-slate-900' : 'text-slate-400'}>
            {selectedOption || 'Select a Bengaluru lake...'}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isOpen && (
          <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">
            <div className="border-b border-slate-200 bg-slate-50 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  aria-label="Search Bengaluru lakes"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setActiveIndex(0)
                  }}
                  placeholder="Search Bengaluru lakes..."
                  className="w-full rounded border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <ul role="listbox" aria-label="Bengaluru lakes" className="max-h-56 overflow-y-auto py-1 text-sm">
              {filteredLakes.map((lake, idx) => {
                const isSelected = selectedOption === lake
                const isActive = activeIndex === idx
                return (
                  <li key={lake} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleChoose(lake)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left transition ${
                        isActive
                          ? 'bg-slate-100 text-slate-900'
                          : isSelected
                            ? 'bg-slate-50 font-semibold text-slate-900'
                            : 'text-slate-700 hover:bg-slate-100'
                      } ${isSelected ? 'font-semibold' : ''}`}
                    >
                      <span className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {lake}
                      </span>
                      {isSelected && (
                        <span className="text-xs font-medium text-slate-600">Selected</span>
                      )}
                    </button>
                  </li>
                )
              })}

              {filteredLakes.length === 0 && (
                <li className="px-3 py-2 text-xs text-slate-500">
                  No listed lake matches &ldquo;{searchTerm}&rdquo;.
                </li>
              )}

              <li
                role="option"
                aria-selected={selectedOption === OTHER_LAKE_OPTION}
                className="mt-1 border-t border-slate-200 pt-1"
              >
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseEnter={() => setActiveIndex(filteredLakes.length)}
                  onClick={() => handleChoose(OTHER_LAKE_OPTION)}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left font-medium transition ${
                    activeIndex === filteredLakes.length || selectedOption === OTHER_LAKE_OPTION
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{OTHER_LAKE_OPTION}</span>
                  <span className="text-xs text-slate-500">Custom entry</span>
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>

      {selectedOption === OTHER_LAKE_OPTION && (
        <div>
          <input
            type="text"
            aria-label="Custom Bengaluru lake name"
            value={customLakeName}
            onChange={(e) => onCustomLakeChange(e.target.value)}
            disabled={disabled}
            maxLength={150}
            placeholder="Enter exact lake name (e.g., Puttenahalli Lake)"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:bg-slate-100"
          />
        </div>
      )}
    </div>
  )
}
