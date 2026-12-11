<?php

declare(strict_types=1);

namespace LLCU\LlcName;

/**
 * Where a name's designator comes from, which decides the designator rules.
 */
enum Context: string
{
    /** Picked from a dropdown beside the field: the name must not end in one. */
    case Dropdown = 'dropdown';

    /** Typed as part of the name: the name must end in one. */
    case Typed = 'typed';

    /** Not asked for, as in a name search: either is fine. */
    case None = 'none';
}
